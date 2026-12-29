import { useState } from 'react'
import type { IslandView } from '@hollowtide/contracts'
import { keepsakeIcon, personOf, uiIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Below } from '../../deep/Below'
import { HollowDoor } from '../../gacha/travel/HollowDoor'
import { Drawn } from '../Drawn'
import { isLand, islandState, landOf } from '../lands'
import { RuleMark } from '../tools/RuleMark'

const placesLeft = ({ nodes }: IslandView) => nodes.filter(({ cleared }) => !cleared).length

function Progress({ island }: { island: IslandView }) {
  const left = placesLeft(island)
  if (!island.unlocked) return <>Not charted yet</>
  if (island.completed && !left) return <>Every place cleared</>
  return <>{left === 1 ? '1 place' : `${left} places`} left of {island.nodes.length}</>
}

export function ChartSlip({ island, onOpen }: { island: IslandView; onOpen: (id: string) => void }) {
  const state = islandState(island)
  const land = landOf(island.id)
  const known = isLand(island.id)
  const [open, setOpen] = useState(false)
  return (
    <section className="pixel chart-slip" data-state={state} data-open={open} aria-label={island.name} aria-live="polite" data-testid="island-note">
      <header>
        <p className="type-label">Levels {island.levels[0]} to {island.levels[1]}</p>
        <h2>{island.name}</h2>
        {state === 'completed' && <Drawn name={`seal-${land.keepsake}`} className="slip-seal" />}
      </header>
      <p className="slip-left">
        <Icon src={uiIcon(state === 'locked' ? 'lock' : 'flag')} />
        <Progress island={island} />
      </p>
      <button type="button" className="slip-pull" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Less' : 'About this island'}</button>
      <p className="slip-tagline">{island.tagline}</p>
      <ul className="slip-facts">
        {known && (
          <li>
            <img src={personOf(land.portrait)} alt="" className="slip-face" data-hidden={state === 'locked'} width={48} height={48} />
            <span>
              <strong>{state === 'locked' ? 'Unknown Warden' : land.warden}</strong>
              {state === 'completed' ? 'Warden, answered' : state === 'open' ? 'Warden, waiting' : 'Nobody has met them yet'}
            </span>
          </li>
        )}
        {known && (
          <li>
            <Icon src={keepsakeIcon(land.keepsake)} />
            <span>
              <strong>{RESOURCE_NAMES[land.keepsake]}</strong>
              Keepsake of this island
            </span>
          </li>
        )}
        {island.travelRule && (
          <li className="slip-rule">
            <RuleMark islandId={island.id} />
            <span>
              <strong>{island.travelRule.name}</strong>
              {island.travelRule.text}
            </span>
          </li>
        )}
      </ul>
      <HollowDoor islandId={island.id} className="chart-below" />
      {island.completed && <Below islandId={island.id} className="chart-below" />}
      {island.unlocked ? (
        <Button weight="primary" size="big" className="chart-go" hint="g" onClick={() => onOpen(island.id)} data-testid="go-ashore">Go ashore</Button>
      ) : (
        <p className="chart-locked" data-testid="locked-by">Finish {island.lockedBy} to chart these waters.</p>
      )}
    </section>
  )
}
