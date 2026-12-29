import type { BattleRewards, BattleView } from '@hollowtide/contracts'
import { uiIcon, vowIcon } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { whoFights } from '../../../life/who'
import { Icon } from '../../../ui/Icon'
import './trial.css'

export type TrialResult = NonNullable<BattleRewards['trial']>
export const trialTitle = ({ passed, kept }: TrialResult) => (passed ? 'PASSED' : kept ? 'NOT YET' : 'VOW BROKEN')

const SEALS = { kept: { icon: 'check', word: 'The vow held' }, broken: { icon: 'close', word: 'The vow broke' } } as const

// What stood in the water comes closer, or stays a reflection
export function TrialVerdict({ battle, trial }: { battle: BattleView; trial: TrialResult }) {
  const { name, into, passed, kept, text } = trial
  const itself = battle.units.find((unit) => unit.side === 0 && unit.name === name)
  const reflection = battle.units.find((unit) => unit.side === 1 && unit.name === into) ?? battle.units.find(({ side }) => side === 1)
  const seal = SEALS[kept ? 'kept' : 'broken']
  return (
    <section className="trial" data-passed={passed} data-kept={kept} data-testid="trial-verdict">
      {itself && (
        <div className="trial-water" aria-hidden>
          <span className="trial-itself"><Familiar form={itself.sprite} {...whoFights(itself)} className="creature-sprite" hold={itself.hp > 0 ? null : 'droop'} scene={{ place: 'result', outcome: passed ? 'won' : 'lost' }} react={passed ? { kind: 'win', key: itself.id } : null} /></span>
          <i className="trial-line" />
          <span className="trial-reflection">{reflection && <Familiar form={(passed ? reflection : itself).sprite} {...whoFights(passed ? reflection : itself)} className="creature-sprite" signs={false} />}</span>
        </div>
      )}
      <div className="pixel night trial-word">
        <p className="trial-seal"><span><Icon src={battle.vow ? vowIcon(battle.vow.id) : uiIcon('waxSeal')} size={48} /><Icon src={uiIcon(seal.icon)} className="trial-stamp" /></span><span><b>{seal.word}</b>{battle.vow && <small>{battle.vow.name}. {battle.vow.text}</small>}</span></p>
        <p data-testid="trial-text">{text}</p>
        {passed && <p className="trial-next">{name} looks into the water, and {into} looks back.</p>}
      </div>
    </section>
  )
}
