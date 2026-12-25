import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { EncounterView } from '@hollowtide/contracts'
import { portraitOf, resourceIcon, roleIcon } from '../../../lib/art'
import { formatChance } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { TypeBadge } from '../../../ui/TypeBadge'
import { useFeature } from '../../bond'
import { Crest } from '../Crest'
import type { Heard } from '../show/Director'
import { RARITY_NAMES } from '../../roster/rarity'
import { firstImpression } from '../words'

function Stars({ star, most }: { star: number; most: number }) {
  return (
    <span className="joined-stars" role="img" aria-label={`${star} of ${most} stars`}>
      {Array.from({ length: most }, (_, i) => <i key={i} data-on={i < star || undefined} data-new={i === star - 1 || undefined} />)}
    </span>
  )
}

// What came of it, in the words of the server
function Outcome({ guest: { species: { name }, nature }, result: { duplicate, creature } }: { guest: EncounterView; result: Heard }) {
  if (!creature) return <p>It found your crew while the answer was on its way.</p>
  if (!duplicate) return <p>The first of its kind in your crew. {firstImpression(nature)}</p>
  const { starGained, shards, dust } = duplicate
  if (!starGained) {
    return (
      <p className="joined-shards" data-testid="duplicate-result">
        <Icon src={resourceIcon('shard')} />
        <span>It has every star a meeting can give. <strong>{shards} shards</strong> instead, and {dust} dust.</span>
      </p>
    )
  }
  return <p data-testid="duplicate-result">They got on at once. Your {name} gained a star, and you gained {dust} dust.</p>
}

interface Props { guest: EncounterView; result: Heard; more: boolean; onNext: () => void }

export function Joined({ guest, result, more, onNext }: Props) {
  const { species: { name, sprite, tier, role, elements }, meeting } = guest
  const { creature, duplicate, chance } = result
  const collecting = useFeature('almanac')
  const paper = useRef<HTMLDivElement>(null)
  // Newer browsers answer with a promise
  useEffect(() => { void paper.current?.scrollIntoView?.({ block: 'nearest' }) }, [])
  return (
    <div ref={paper} className="pixel joined rise" data-tier={tier} role="status" data-testid="throw-result" data-caught>
      <img src={portraitOf(sprite)} alt="" width={96} height={96} draggable={false} />
      <div className="joined-words">
        <h2>{name} is coming with you</h2>
        <p className="joined-traits">
          <span className="who-tier" data-tier={tier}><Crest tier={tier} />{RARITY_NAMES[tier]}</span>
          {elements.map((element) => <TypeBadge key={element} element={element} />)}
          <span><Icon src={roleIcon(role)} /> {role}</span>
          {duplicate?.starGained && creature && <Stars star={creature.star} most={creature.maxStar} />}
        </p>
        <Outcome guest={guest} result={result} />
        <p className="joined-links">
          {creature && <Link to={`/collection/${creature.id}`}>See {name}</Link>}
          {meeting === 'new' && collecting && <Link to="/almanac">New in your Almanac</Link>}
          {chance !== null && chance < 100 && <span>It said yes at {formatChance(chance)}</span>}
        </p>
      </div>
      {more && <Button weight="primary" onClick={onNext} data-focus-first data-testid="next-guest">Next guest</Button>}
    </div>
  )
}
