import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { EncounterView, ThrowResult } from '@hollowtide/contracts'
import { portraitOf, resourceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { useFeature } from '../../bond'

function Stars({ star, most }: { star: number; most: number }) {
  return (
    <span className="joined-stars" role="img" aria-label={`${star} of ${most} stars`}>
      {Array.from({ length: most }, (_, i) => <i key={i} data-on={i < star || undefined} data-new={i === star - 1 || undefined} />)}
    </span>
  )
}

// What came of it, in the words of the server
function Outcome({ name, result: { duplicate, creature } }: { name: string; result: ThrowResult }) {
  if (!duplicate) return <p>{creature ? 'The first of its kind in your crew.' : 'It found your crew while you were away.'}</p>
  const { starGained, shards, dust } = duplicate
  if (!starGained) {
    return (
      <p className="joined-shards" data-testid="duplicate-result">
        <Icon src={resourceIcon('shard')} />
        <span>It has every star a meeting can give. <strong>{shards} shards</strong> instead, and {dust} dust.</span>
      </p>
    )
  }
  return (
    <p data-testid="duplicate-result">
      They got on at once. Your {name} gained a star, and you gained {dust} dust.
    </p>
  )
}

interface Props { guest: EncounterView; result: ThrowResult; others: number; onNext: () => void }

export function Joined({ guest: { species: { name, sprite, tier }, meeting }, result, others, onNext }: Props) {
  const { creature, duplicate } = result
  const collecting = useFeature('almanac')
  const paper = useRef<HTMLDivElement>(null)
  // Newer browsers answer with a promise
  useEffect(() => { void paper.current?.scrollIntoView?.({ block: 'nearest' }) }, [])
  return (
    <div ref={paper} className="pixel joined rise" data-tier={tier} role="status" data-testid="throw-result" data-caught>
      <img src={portraitOf(sprite)} alt="" width={96} height={96} draggable={false} />
      <div className="joined-words">
        <h2>{name} is coming with you</h2>
        {duplicate?.starGained && creature && <Stars star={creature.star} most={creature.maxStar} />}
        <Outcome name={name} result={result} />
        <p className="joined-links">
          {creature && <Link to={`/collection/${creature.id}`}>See {name}</Link>}
          {meeting === 'new' && collecting && <Link to="/almanac">New in your Almanac</Link>}
        </p>
      </div>
      {others > 0 && <Button weight="primary" onClick={onNext} data-focus-first data-testid="next-guest">{others === 1 ? 'One more waits' : `${others} more wait`}</Button>}
    </div>
  )
}
