import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { DeepView, GuideView, MillView, PlayerView } from '@hollowtide/contracts'
import { menuIcon, nodeIcon, type Place } from '../../lib/art'
import { pressed } from '../../ui/feel'
import { Icon } from '../../ui/Icon'
import { teamPageOf } from '../guide/doors'
import { useGuideMemory } from '../guide/memory'
import type { Call } from './call'
import { useCrew } from './crew/useCrew'
import { destinationsFor } from './destinations'
import { CallPanel } from './hud/CallPanel'
import { CrewLayer } from './hud/CrewLayer'
import { DrifterPlate } from './hud/DrifterPlate'
import { Landmarks } from './hud/Landmarks'
import { QuayBoard } from './hud/QuayBoard'
import { Supplies } from './hud/Supplies'
import { hourNow } from './scene/light'
import { useStage, wishes } from './scene/useStage'
import { firstColors } from './scene/firstColors'
import { useClearing, useViewport } from './viewport'
import './home.css'

interface Props { player: PlayerView; call: Call; callers: number; deep?: DeepView; mill?: MillView; locks?: GuideView['locks'] }

export function Home({ player, call, callers, deep, mill, locks }: Props) {
  const { width, height } = useViewport()
  const canvas = useRef<HTMLCanvasElement>(null)
  const home = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const { inset, covers } = useClearing(home, dock)
  const [lit, setLit] = useState<Place | null>(null)
  const { crew, empty } = useCrew(player.loadout)
  const { stage, failed } = useStage(canvas, { width, height, inset, covers, tide: player.storyFinished })
  const [{ visited, seen }] = useGuideMemory(player)
  const moorings = destinationsFor(player, { callers, deep, mill, visited, seen, locks })
  const fresh = moorings.flatMap(({ places }) => places).find(({ state, told }) => state === 'new' && told)?.place ?? null
  const teamPage = teamPageOf(player.journey.open) ?? '/cove'

  useEffect(() => stage?.point(lit ?? fresh), [stage, lit, fresh])

  return (
    <div ref={home} className="home">
      <div ref={dock} className="home-dock">
        <CallPanel call={call} />
        <QuayBoard moorings={moorings} call={call} lit={lit} onLight={setLit} />
      </div>
      <header className="home-top">
        <DrifterPlate player={player} lead={crew[0]?.creature?.species.sprite ?? null} />
        {crew.length > 0 && (!player.journey.step || player.creatureCount > 1) && (
          <Link className="btn btn-dark btn-small home-team" data-cover to={teamPage} onClick={pressed} data-testid="hub-edit-team">
            <Icon src={menuIcon('team')} />
            Change team
          </Link>
        )}
        <Link className="btn btn-dark btn-small home-cove" data-cover to="/cove" onClick={pressed} data-testid="hub-cove">
          <Icon src={nodeIcon('spring')} />
          The Cove
        </Link>
        {player.journey.open.includes('harbour') && (
          <Link className="btn btn-dark btn-small home-practice" data-cover to="/practice" onClick={pressed} data-testid="hub-practice">
            <Icon src={menuIcon('practice')} />
            Practice
          </Link>
        )}
        <Supplies balances={player.balances} />
      </header>
      <div
        className="home-scene"
        style={failed ? undefined : { background: firstColors(wishes().hour ?? hourNow()) }}
        onPointerMove={(event) => event.pointerType === 'mouse' && stage?.camera && stage.pointer(event.clientX, event.clientY)}
      >
        <canvas ref={canvas} data-ready={stage !== null} aria-hidden />
        {width >= 1024 && <Landmarks moorings={moorings} box={{ width, height, inset }} onLight={setLit} />}
        <CrewLayer stage={stage} failed={failed} crew={crew} empty={empty} spareTo={player.creatureCount > crew.length ? teamPage : '/encounter'} />
      </div>
    </div>
  )
}
