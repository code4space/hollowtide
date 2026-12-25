import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { Screen } from '../../ui/Screen'
import { Loft } from './collection/Loft'
import { TeamBar } from './collection/TeamBar'
import { useTeamDraft } from './collection/useTeamDraft'
import { TileFace } from './CreatureTile'
import { RosterBrowser } from './RosterBrowser'
import { tileLabel } from './tileLabel'
import './wall.css'

const NOBODY: string[] = []

function Roost() {
  const loadout = useGetPlayerQuery().data?.loadout ?? NOBODY
  const draft = useTeamDraft(loadout)

  const openTile = (creature: CreatureView, index: number) => (
    <Link
      className="tile"
      data-tier={creature.species.tier}
      data-focus-first={index === 0 || undefined}
      to={`/collection/${creature.id}`}
      aria-label={tileLabel(creature)}
      onClick={() => audio.play('click')}
      data-testid="creature-tile"
    >
      <TileFace creature={creature} />
    </Link>
  )
  const pickTile = (creature: CreatureView) => {
    const chosen = draft.team.includes(creature.id)
    return (
      <button
        type="button"
        className="tile"
        data-tier={creature.species.tier}
        aria-pressed={chosen}
        aria-label={tileLabel(creature)}
        disabled={!chosen && draft.full}
        onClick={() => draft.toggle(creature.id)}
        data-testid="pick-tile"
      >
        <TileFace creature={creature} />
      </button>
    )
  }

  return (
    <div className="roost" data-editing={draft.editing}>
      <div className="roost-wall" aria-hidden />
      <Loft draft={draft} />
      <RosterBrowser evolving renderTile={draft.editing ? pickTile : openTile} />
      {draft.editing && <TeamBar draft={draft} />}
    </div>
  )
}

export default function CollectionPage() {
  return (
    <Screen title="Collection" testId="screen-collection" scene={null}>
      <Roost />
    </Screen>
  )
}
