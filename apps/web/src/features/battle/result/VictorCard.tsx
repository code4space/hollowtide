import type { CSSProperties } from 'react'
import type { UnitSummary } from '@hollowtide/contracts'
import { Familiar } from '../../../life/Familiar'
import { whoFights } from '../../../life/who'
import { Growth } from './Growth'
import type { Victor } from './victors'

const FEATS: [keyof UnitSummary, string][] = [
  ['dealt', 'Dealt'], ['taken', 'Taken'], ['healed', 'Healed'], ['shielded', 'Shielded'], ['knockouts', 'Felled'],
]

interface Props {
  victor: Victor
  index: number
  won: boolean
  settled: boolean
}

// The creature stands on its own card
export function VictorCard({ victor, index, won, settled }: Props) {
  const { unit, feats, growth, title } = victor
  const down = unit.hp <= 0
  return (
    <li className="victor" data-down={down} style={{ '--nth': index } as CSSProperties}>
      <span className="victor-body">
        <Familiar
          form={unit.sprite}
          {...whoFights(unit)}
          className="creature-sprite"
          hold={down ? 'droop' : null}
          scene={{ place: 'result', outcome: won ? 'won' : 'lost' }}
          react={down ? null : { kind: won ? 'win' : 'lose', key: unit.id }}
        />
      </span>
      <div className="pixel night victor-card" data-element={unit.elements[0]}>
        <h2>{unit.name}</h2>
        {title && <p className="victor-title">{title}</p>}
        {growth && growth.expGained > 0 && <Growth growth={growth} delay={700 + index * 160} settled={settled} />}
        {feats && (
          <dl className="victor-feats">
            {FEATS.map(([feat, label]) => (
              <div key={feat} data-none={!feats[feat]}>
                <dt>{label}</dt>
                <dd className="num">{feats[feat]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </li>
  )
}
