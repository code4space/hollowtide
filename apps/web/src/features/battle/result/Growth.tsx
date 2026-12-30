import { useEffect, type CSSProperties } from 'react'
import type { BattleRewards } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { uiIcon } from '../../../lib/art'
import { percentOf } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'

interface Props {
  growth: BattleRewards['creatures'][number]
  delay: number
  settled: boolean
}

const FILL = 900

export function Growth({ growth, delay, settled }: Props) {
  const creature = useGetCreatureQuery(growth.id, { refetchOnMountOrArgChange: true }).data
  const levels = growth.levelAfter - growth.levelBefore
  const max = creature?.expToNext ?? 0
  const after = creature && max ? percentOf(creature.exp, max) : 100
  const before = creature && max && !levels ? percentOf(creature.exp - growth.expGained, max) : 0
  const style = { '--from': before / 100, '--to': after / 100, '--wait': `${delay}ms` } as CSSProperties

  useEffect(() => {
    if (levels > 0 && !settled) audio.play('levelUp', { delay: delay + FILL })
    // only once, when the show begins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="growth" style={style}>
      <p>
        <span className="growth-level">
          Lv.{growth.levelAfter}
        </span>
        <span className="num">+{growth.expGained} EXP</span>
      </p>
      <div className="growth-bar" aria-hidden>
        {creature && <span data-leveled={levels > 0} />}
      </div>
      {levels > 0 && <em className="level-up">Level up!</em>}
      {growth.affinity > 0 && (
        <p className="growth-bond" data-closer={growth.rankUp !== null}>
          <Icon src={uiIcon('heart')} size={16} /> {growth.rankUp ? `Now ${growth.rankUp}` : `+${growth.affinity}`}
        </p>
      )}
    </div>
  )
}
