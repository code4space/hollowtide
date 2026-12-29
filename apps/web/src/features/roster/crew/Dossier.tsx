import { useLayoutEffect, useRef, type Ref } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, roleIcon, statIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { CreatureImage } from '../../../ui/CreatureImage'
import { Icon } from '../../../ui/Icon'
import { Explained } from '../dossier/Explained'
import { Gifts, Matchups } from '../dossier/Gifts'
import { Links } from '../dossier/Links'
import { Moves } from '../dossier/Moves'
import { Numbers } from '../dossier/Numbers'
import { RarityMark } from '../RarityMark'
import { TALENTS } from '../talents'
import { placeOf } from '../team/lineupState'
import { Beside } from './Beside'
import { Changes } from './Changes'
import { planFor, useCrew } from './crewContext'
import { useGaze } from './gaze'
import { obstacleOf } from './outlook'
import './crewDossier.css'

export function DossierHead({ creature }: { creature: CreatureView }) {
  const { lineup: { team }, scouting: { lookFor } } = useCrew()
  const { species, star, bond } = creature
  const { level, power } = lookFor(creature.id)?.numbers ?? creature
  const place = placeOf(team, creature.id)
  return (
    <header className="roost-about-head">
      <span className="tile-art" data-place={species.elements[0]}>
        <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" look={bond.look} />
      </span>
      <div>
        <h2>{species.name}</h2>
        <p className="roost-about-kinds">
          <span><Icon src={roleIcon(species.role)} />{species.role}</span>
          {species.elements.map((element) => <span key={element}><Icon src={elementIcon(element)} />{element}</span>)}
        </p>
        <p className="roost-about-kinds">
          <span>Lv {level}</span>
          <span><Icon src={statIcon('power')} size={16} label="power" />{power}</span>
          <span><Icon src={statIcon('star')} size={16} label="stars" />{star}</span>
          <RarityMark tier={species.tier} />
        </p>
      </div>
      {place !== null && <span className="roost-about-place"><Icon src={uiIcon('flag')} size={16} />Place {place}</span>}
    </header>
  )
}

export function DossierActs({ creature, onCompare }: { creature: CreatureView; onCompare: () => void }) {
  const crew = useCrew()
  const { gaze, lineup } = crew
  const { pinned } = useGaze(gaze)
  const { label, run, obstacle } = planFor(crew, creature)
  const isPinned = pinned?.id === creature.id
  function hold() {
    if (pinned && !isPinned) return onCompare()
    audio.play('select')
    gaze.pin(isPinned ? null : creature)
  }
  return (
    <div className="roost-about-acts">
      <Button
        weight={lineup.team.includes(creature.id) ? 'normal' : 'primary'}
        disabled={obstacle !== undefined}
        onClick={run}
        data-testid="dossier-pick"
      >
        {label}
      </Button>
      <Button tone="dark" aria-pressed={isPinned} hint="c" onClick={hold} data-testid="dossier-pin">{isPinned ? 'Held' : 'Compare'}</Button>
    </div>
  )
}

const NOTHING = { hp: 0, atk: 0, def: 0, spd: 0 }

export function DossierBody({ creature, onCompare }: { creature: CreatureView; onCompare: () => void }) {
  const { gaze, scouting: { lookFor }, unavailable, lineup: { team } } = useCrew()
  const { pinned } = useGaze(gaze)
  const look = lookFor(creature.id)
  const other = pinned && pinned.id !== creature.id ? pinned : null
  const otherStats = other && (lookFor(other.id)?.numbers.stats ?? other.stats)
  const obstacle = team.includes(creature.id) ? undefined : obstacleOf(unavailable, creature)
  return (
    <>
      <p className="roost-gist"><Explained text={creature.gist} /></p>
      {creature.talents.length > 0 && (
        <ul className="roost-talents" aria-label="What it brings">
          {creature.talents.map((id) => <li key={id}><Icon src={TALENTS[id].icon} size={16} />{TALENTS[id].name}</li>)}
        </ul>
      )}
      {look && look.strong.length + look.wary.length > 0 && (
        <p className="roost-here" data-testid="here">
          {look.strong.length > 0 && <span data-good="true"><Icon src={uiIcon('target')} size={16} />Strong here against {look.strong.join(', ')}</span>}
          {look.wary.length > 0 && <span data-good="false"><Icon src={uiIcon('skull')} size={16} />Wary of {look.wary.join(', ')} here</span>}
        </p>
      )}
      {obstacle && <p className="roost-obstacle" role="note"><Icon src={uiIcon('lock')} /><span><b>{obstacle.why}</b>{obstacle.remedy && <> {obstacle.remedy}</>}</span></p>}
      {pinned && !other && <p className="roost-held" role="status"><Icon src={uiIcon('bookmark')} />Held for comparing. Look at somebody else to see what differs.</p>}
      {other && <Beside creature={creature} pinned={other} onOpen={onCompare} onUnpin={() => gaze.pin(null)} />}
      <Changes creature={creature} />
      <section>
        <h3>What it can do</h3>
        <Moves creature={creature} />
      </section>
      <section>
        <h3>Strengths</h3>
        <Numbers
          creature={creature}
          figures={look?.numbers ?? { level: creature.level, stats: creature.stats, power: creature.power, best: NOTHING }}
          other={other && otherStats ? { name: other.species.name, stats: otherStats } : undefined}
        />
        <Matchups species={creature.species} />
      </section>
      <section>
        <h3>Always at work</h3>
        <Gifts creature={creature} all />
      </section>
      {look && (
        <section>
          <h3>Works well with</h3>
          <Links links={look.links} />
        </section>
      )}
    </>
  )
}

interface Props {
  creature: CreatureView
  onCompare: () => void
  ref: Ref<HTMLElement>
}

// Beside the grid, for whoever the player looks at
export function Dossier({ creature, onCompare, ref }: Props) {
  const body = useRef<HTMLDivElement>(null)
  // Everybody is read from the top
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0 }, [creature.id])
  return (
    <aside ref={ref} className="pixel night roost-about" data-reader aria-label={`About ${creature.species.name}`} data-testid="dossier" data-who={creature.id}>
      <DossierHead creature={creature} />
      <DossierActs creature={creature} onCompare={onCompare} />
      <div ref={body} className="roost-about-body" tabIndex={-1}><DossierBody creature={creature} onCompare={onCompare} /></div>
    </aside>
  )
}
