import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { Screen } from '../../ui/Screen'
import { Loft } from './collection/Loft'
import { TileFace } from './CreatureTile'
import { SavedTeamSheet } from './crew'
import { useKeptScroll } from './keptScroll'
import { RosterBrowser } from './RosterBrowser'
import { placeOf } from './team/lineupState'
import { tileLabel } from './tileLabel'
import './wall.css'

const NOBODY: string[] = []

function Roost() {
  const loadout = useGetPlayerQuery().data?.loadout ?? NOBODY
  const [teaming, setTeaming] = useState(false)
  const { search } = useLocation()
  const leaveMark = useKeptScroll()

  const openTile = (creature: CreatureView, index: number) => {
    const place = placeOf(loadout, creature.id)
    return (
      <Link
        className="tile"
        data-tier={creature.species.tier}
        data-focus-first={index === 0 || undefined}
        to={`/collection/${creature.id}`}
        state={{ shelf: search }}
        aria-label={tileLabel(creature, place)}
        aria-description={creature.gist}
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

  return (
    <div className="roost">
      <div className="roost-wall" aria-hidden />
      <Loft team={loadout} onChange={() => setTeaming(true)} />
      <RosterBrowser evolving team={loadout} renderTile={openTile} />
      {teaming && <SavedTeamSheet loadout={loadout} hint="This team goes along wherever you do not choose another." onClose={() => setTeaming(false)} />}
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
