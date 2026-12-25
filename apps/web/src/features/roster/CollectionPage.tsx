import { Link, useLocation } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { Screen } from '../../ui/Screen'
import { Loft } from './collection/Loft'
import { TeamBar } from './collection/TeamBar'
import { useTeamDraft } from './collection/useTeamDraft'
import { TileFace } from './CreatureTile'
import { PickTile } from './PickTile'
import { useKeptScroll } from './keptScroll'
import { RosterBrowser } from './RosterBrowser'
import { dragOut } from './team/drag'
import { placeOf } from './team/lineupState'
import { useFinePointer } from './team/useFinePointer'
import { twinIn } from './team/useTeam'
import { tileLabel } from './tileLabel'
import { useRosterParams } from './useRosterParams'
import './wall.css'

const NOBODY: string[] = []

function Roost() {
  const loadout = useGetPlayerQuery().data?.loadout ?? NOBODY
  const draft = useTeamDraft(loadout)
  const { lineup, members } = draft
  const { team, incoming, send, roster } = lineup
  const { search } = useLocation()
  const { update } = useRosterParams()
  const draggable = useFinePointer()
  const leaveMark = useKeptScroll()

  const openTile = (creature: CreatureView, index: number) => {
    const place = placeOf(team, creature.id)
    return (
      <Link
        className="tile"
        data-tier={creature.species.tier}
        data-focus-first={index === 0 || undefined}
        to={`/collection/${creature.id}`}
        state={{ shelf: search }}
        aria-label={tileLabel(creature, place)}
        onClick={() => {
          leaveMark()
          audio.play('click')
        }}
        data-testid="creature-tile"
      >
        <TileFace creature={creature} place={place} />
      </Link>
    )
  }
  const pickTile = (creature: CreatureView) => {
    const place = placeOf(team, creature.id)
    const newcomer = { id: creature.id, twin: twinIn(members, creature) }
    return (
      <PickTile
        creature={creature}
        place={place}
        pressed={place !== null || incoming === creature.id}
        onPick={() => send({ type: 'tile', ...newcomer })}
        onDrag={draggable ? (event) => dragOut(event, newcomer) : undefined}
        peeks
      />
    )
  }

  return (
    <div className="roost" data-editing={draft.editing}>
      <div className="roost-wall" aria-hidden />
      <Loft draft={draft} />
      <div ref={roster}>
        <RosterBrowser evolving team={team} renderTile={draft.editing ? pickTile : openTile} />
      </div>
      {draft.editing && <TeamBar draft={draft} onSeek={(role) => update({ role })} />}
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
