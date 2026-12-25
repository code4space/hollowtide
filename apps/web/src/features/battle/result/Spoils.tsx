import { useEffect, type CSSProperties } from 'react'
import type { Balances, Resource } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { useCount } from './useCount'

const START = 1100
const GAP = 220
const FLIGHT = 420

interface SpoilProps { resource: Resource; gain: number; total: number | undefined; delay: number; settled: boolean }

function Spoil({ resource, gain, total, delay, settled }: SpoilProps) {
  const count = useCount((total ?? gain) - gain, total ?? 0, delay + FLIGHT, settled || total === undefined)
  return (
    <li className="spoil" style={{ '--wait': `${delay}ms` } as CSSProperties}>
      <img src={resourceIcon(resource)} alt="" />
      <span className="spoil-name">{RESOURCE_NAMES[resource]}</span>
      <b className="num">+{gain}</b>
      {total !== undefined && (
        <span className="pill spoil-purse">
          <span className="sr-only">You now have </span>
          <span className="num">{count}</span>
          {[0, 1, 2].map((coin) => (
            <img key={coin} className="spoil-coin" src={resourceIcon(resource)} alt="" style={{ '--coin': coin } as CSSProperties} />
          ))}
        </span>
      )}
    </li>
  )
}

// What the server paid flies into the purse
export function Spoils({ balances, trainerExp, settled }: { balances: Partial<Balances>; trainerExp: number; settled: boolean }) {
  const { data, isFetching } = useGetPlayerQuery(undefined, { refetchOnMountOrArgChange: true })
  const gains = Object.entries(balances).filter(([, amount]) => amount) as [Resource, number][]

  useEffect(() => {
    if (gains.length > 0 && !settled) audio.play('reward', { delay: START + FLIGHT })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (gains.length === 0 && trainerExp === 0) return null
  return (
    <ul className="spoils" aria-label="Rewards">
      {gains.map(([resource, gain], index) => (
        <Spoil key={resource} resource={resource} gain={gain} total={isFetching ? undefined : data?.balances[resource]} delay={START + index * GAP} settled={settled} />
      ))}
      {trainerExp > 0 && (
        <li className="spoil" style={{ '--wait': `${START + gains.length * GAP}ms` } as CSSProperties}>
          <span className="spoil-name">Trainer EXP</span>
          <b className="num">+{trainerExp}</b>
        </li>
      )}
    </ul>
  )
}
