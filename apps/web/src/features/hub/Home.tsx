import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { PlayerView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { menuIcon, type Place } from '../../lib/art'
import { Icon } from '../../ui/Icon'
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

export function Home({ player, call, callers }: { player: PlayerView; call: Call; callers: number }) {
  const { width, height } = useViewport()
  const canvas = useRef<HTMLCanvasElement>(null)
  const home = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const { inset, covers } = useClearing(home, dock)
  const [lit, setLit] = useState<Place | null>(null)
  const { crew, empty } = useCrew(player.loadout)
  const { stage, failed } = useStage(canvas, { width, height, inset, covers, tide: player.storyFinished })
  const moorings = destinationsFor(player, callers)

  const light = (place: Place | null) => {
    setLit(place)
    stage?.point(place)
  }

  return (
    <div ref={home} className="home">
      <div ref={dock} className="home-dock">
        <CallPanel call={call} />
        <QuayBoard moorings={moorings} call={call} lit={lit} onLight={light} />
      </div>
      <header className="home-top">
        <DrifterPlate player={player} lead={crew[0]?.creature?.species.sprite ?? null} />
        {crew.length > 0 && (
          <Link className="btn btn-dark btn-small home-team" data-cover to="/prepare" onClick={() => audio.play('click')} data-testid="hub-edit-team">
            <Icon src={menuIcon('team')} />
            Change team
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
        {width >= 1024 && <Landmarks moorings={moorings} box={{ width, height, inset }} onLight={light} />}
        <CrewLayer stage={stage} failed={failed} crew={crew} empty={empty} />
      </div>
    </div>
  )
}
