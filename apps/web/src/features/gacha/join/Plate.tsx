import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { EncounterView } from '@hollowtide/contracts'
import { natureIcon, resourceIcon, roleIcon } from '../../../lib/art'
import { formatChance, NATURE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { TypeBadge } from '../../../ui/TypeBadge'
import { useFeature } from '../../bond'
import { RARITY_NAMES } from '../../roster/rarity'
import { BOARDS } from '../NameBoard'
import { PLATE } from '../show/cues'
import type { Heard } from '../show/Director'
import { firstImpression } from '../words'
import { CrewStars, TierStars } from './Stars'
import './plate.css'

const Watch = lazy(() => import('../../battle/theatre/Watch'))

// What came of it, in the words of the server
function News({ name, result: { duplicate, creature } }: { name: string; result: Heard }) {
  if (!creature) return <p className="plate-news">It found your crew while the answer was on its way.</p>
  if (!duplicate) return <p className="plate-news" data-kind="new"><i className="plate-stamp">New</i>The first of its kind in your crew.</p>
  const { starGained, shards, dust } = duplicate
  if (!starGained) {
    return (
      <p className="plate-news" data-kind="shards" data-testid="duplicate-result">
        <Icon src={resourceIcon('shard')} size={32} />
        <span>It has every star a meeting can give. <strong>{shards} shards</strong> instead, and {dust} dust.</span>
      </p>
    )
  }
  return (
    <p className="plate-news" data-kind="star" data-testid="duplicate-result">
      <CrewStars star={creature.star} most={creature.maxStar} />
      <span>They got on at once. Your {name} gained a star, and you gained {dust} dust.</span>
    </p>
  )
}

function Leaf({ guest: { species: { id }, rumour, nature } }: { guest: EncounterView }) {
  const collecting = useFeature('almanac')
  return (
    <section className="plate-leaf" aria-label="Almanac">
      <p>{rumour}</p>
      <p>{firstImpression(nature)}</p>
      {collecting && <Link to={`/almanac/${id}`}>Its page in the Almanac</Link>}
    </section>
  )
}

interface Props { guest: EncounterView; result: Heard; more: boolean; onNext: () => void }

export function Plate({ guest, result, more, onNext }: Props) {
  const { species: { name, tier, role, elements }, epithet, nature, meeting } = guest
  const { creature, duplicate, chance } = result
  const [watching, setWatching] = useState(false)
  // Hundreds of these are read
  const isBrief = meeting === 'crew' && tier < 3
  const paper = useRef<HTMLElement>(null)
  // Newer browsers answer with a promise
  useEffect(() => { void paper.current?.scrollIntoView?.({ block: 'nearest' }) }, [])

  const timing = { '--stars': `${PLATE.stars}s`, '--apart': `${PLATE.apart}s`, '--news': `${PLATE.stars + tier * PLATE.apart + PLATE.news}s` } as CSSProperties
  return (
    <article ref={paper} className="plate" style={timing} data-tier={tier} data-brief={isBrief || undefined} aria-labelledby="plate-name" data-testid="throw-result" data-caught>
      <header className={`plate-head ${BOARDS[tier]}`}>
        <TierStars tier={tier} />
        <h2 id="plate-name">{name} <small>is coming with you</small></h2>
        <p className="plate-rank">{RARITY_NAMES[tier]}. <span>{epithet}</span></p>
      </header>
      <div className="pixel plate-page">
        <p className="plate-traits">
          {elements.map((element) => <TypeBadge key={element} element={element} />)}
          <span><Icon src={roleIcon(role)} />{role}</span>
          {nature && <span><Icon src={natureIcon(nature)} />{NATURE_NAMES[nature]}</span>}
        </p>
        <News name={name} result={result} />
        {creature && !isBrief && (
          <p className="plate-own">
            <span>Ultimate</span>
            <strong>{creature.ultimate.name}</strong>
            <Button size="small" onClick={() => setWatching(true)} data-testid="watch-ultimate">Watch it</Button>
          </p>
        )}
        {!duplicate && !isBrief && <Leaf guest={guest} />}
        <p className="plate-foot">
          {creature && <Link to={`/collection/${creature.id}`}>See {name}</Link>}
          {chance !== null && chance < 100 && <span>It said yes at {formatChance(chance)}</span>}
        </p>
      </div>
      {more && <Button weight="primary" onClick={onNext} data-focus-first data-testid="next-guest">Next guest</Button>}
      {watching && creature && <Suspense><Watch creatureId={creature.id} move={creature.ultimate} onClose={() => setWatching(false)} /></Suspense>}
    </article>
  )
}
