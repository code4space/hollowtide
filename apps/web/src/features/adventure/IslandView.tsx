import { useRef, useState } from 'react'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input/shortcuts'
import { prefersReducedMotion } from '../../lib/motion'
import { ErrorAlert } from '../../ui/states'
import { CommandChoice } from '../battle/prepare/CommandChoice'
import { Below } from '../deep/Below'
import { HollowDoor } from '../gacha/travel/HollowDoor'
import { ResumeBattle } from '../battle/ResumeBattle'
import { teamPageOf } from '../guide/doors'
import { useHush } from '../guide/hush'
import { SavedTeamSheet, type Foes } from '../roster/crew'
import type { BattleMode, IslandView as Island } from '@hollowtide/contracts'
import { LeaveSheet } from './LeaveSheet'
import { IslandMap } from './map/IslandMap'
import { arrivalTime } from './map/pace'
import { wayBetween } from './map/pier'
import { PlaceSlip } from './slip/PlaceSlip'
import { SetOutSlip } from './slip/SetOutSlip'
import { Instrument } from './tools/Instrument'
import { TravelBar, WaitingBar } from './TravelBar'
import { useChanges } from './useChanges'
import { useExpeditionSteps, type Scene } from './useExpeditionSteps'
import './island.css'
import './slip/slip.css'

const BELLS = ['warden', 'lamp', 'seal']

// What still stands in the way here, or what stood there once
function foesOn({ name, nodes }: Island): Foes {
  const fights = nodes.filter(({ foes }) => foes !== null)
  const ahead = fights.filter(({ cleared }) => !cleared)
  const elements = (ahead.length ? ahead : fights).flatMap(({ foes }) => foes?.elements ?? [])
  const level = Math.min(...ahead.flatMap((node) => node.level ?? []))
  return { ...(Number.isFinite(level) && { level }), title: ahead.length ? `Still ahead on ${name}` : `They live on ${name}`, kinds: [...new Set(elements)].map((element) => [element]) }
}

interface Props { latest: Scene; fighting: BattleMode | null }

export function IslandView({ latest, fighting }: Props) {
  const player = useGetPlayerQuery().data
  const loadout = player?.loadout ?? []
  const [teaming, setTeaming] = useState(false)
  const onTeam = teamPageOf(player?.journey.open ?? []) ? () => { audio.play('click'); setTeaming(true) } : undefined
  const [picked, setPicked] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const paper = useRef<HTMLDivElement>(null)
  const steps = useExpeditionSteps(latest, () => setPicked(null))
  const { island, expedition } = steps
  useHush(steps.busy)
  const changes = useChanges(island, expedition)

  const nodeOf = (id: string | null | undefined) => island.nodes.find((node) => node.id === id)
  const next = expedition && (expedition.choices.length || steps.result ? expedition.nodeId : expedition.moves[0] ?? expedition.nodeId)
  const selected = nodeOf(picked ?? next) ?? island.nodes[0]!
  const canGo = Boolean(expedition?.moves.includes(selected.id)) && !steps.busy && !(fighting && selected.level !== null)

  // The paper may lie below the fold
  function select(id: string) {
    setPicked(id)
    requestAnimationFrame(() => paper.current?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }))
  }

  function travel(nodeId: string) {
    audio.play('step')
    audio.play('step', { delay: 0.25, pitch: 1.1 })
    if (BELLS.includes(nodeOf(nodeId)?.kind ?? '')) audio.play('bell', { delay: 0.7 })
    void steps.move(nodeId, arrivalTime(wayBetween(island.nodes, steps.partyAt!, nodeId), expedition!.team.length))
  }
  function bringAlong(creatureId: string) {
    audio.play('step')
    void steps.join(creatureId)
  }
  useShortcuts({ g: { run: () => canGo && travel(selected.id), label: 'Go to the chosen place' } }, { title: 'Island', active: expedition !== null })

  useShortcuts({ t: { run: () => onTeam?.(), label: 'Change the team' } }, { title: 'Island', active: expedition === null && onTeam !== undefined })

  return (
    <div className="isle-room" data-mode={expedition ? 'travel' : 'plan'}>
      <IslandMap
        island={island}
        expedition={expedition}
        selectedId={expedition || picked ? selected.id : null}
        revealed={changes.revealed}
        partyAt={steps.partyAt}
        onSelect={select}
      />
      <div className="isle-top">
        <Instrument island={island} expedition={expedition} />
        <p className="isle-news" role="status" data-testid="travel-news">{changes.lines.join(' ')}</p>
      </div>
      <div className="isle-side">
        {fighting && <ResumeBattle mode={fighting} />}
        <ErrorAlert error={steps.error} />
        {(expedition || picked) && (
          <div ref={paper}>
            <PlaceSlip
              key={selected.id}
              islandId={island.id}
              node={selected}
              expedition={expedition}
              result={steps.result}
              busy={steps.busy}
              fighting={fighting !== null}
              onMove={travel}
              onChoose={(choiceId) => void steps.choose(choiceId)}
            />
          </div>
        )}
        {!expedition && (
          <SetOutSlip key={`${island.id}-${island.camps.length}`} island={island} teamSize={loadout.length} onTeam={onTeam} busy={steps.busy} onSetOut={(campId) => void steps.start(campId, loadout)} />
        )}
        {!expedition && <HollowDoor islandId={island.id} />}
        {!expedition && island.completed && <Below islandId={island.id} />}
        {!expedition && <CommandChoice />}
      </div>
      {expedition ? <TravelBar team={expedition.team} loadout={loadout} busy={steps.busy || expedition.inBattle} onJoin={bringAlong} onLeave={() => setLeaving(true)} /> : <WaitingBar loadout={loadout} onChange={onTeam} />}
      {teaming && !expedition && <SavedTeamSheet loadout={loadout} foes={foesOn(island)} hint="HP carries over between fights. Camps restore everything." onClose={() => setTeaming(false)} />}
      {leaving && expedition && (
        <LeaveSheet
          onClose={() => setLeaving(false)}
          onConfirm={() => {
            setLeaving(false)
            void steps.leave()
          }}
        />
      )}
    </div>
  )
}
