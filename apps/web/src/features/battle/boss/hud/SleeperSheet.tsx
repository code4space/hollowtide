import type { BattleView, UnitView } from '@hollowtide/contracts'
import { useGetDeepQuery } from '../../../../api/endpoints'
import { iconOf, sleeperIcon } from '../../../../lib/art'
import { Modal } from '../../../../ui/Modal'
import { foesOf, isRaised } from '../figure'

function Plan({ unit }: { unit: UnitView }) {
  const { intent } = unit
  if (!intent) return null
  return (
    <li>
      <img src={iconOf(unit.sprite)} alt={unit.name} width={48} height={48} />
      <div>
        <p><strong>{intent.label}</strong>{isRaised(unit) ? ' is raised' : intent.winding ? ' is raised next' : ' comes next'}</p>
        {intent.text && <p>{intent.text}.</p>}
        {intent.answer && <p className="sleeper-answer">{intent.answer}</p>}
      </div>
    </li>
  )
}

// The rule as far as it is known, and what helped so far
export function SleeperSheet({ battle, onClose }: { battle: BattleView; onClose: () => void }) {
  const { boss } = battle
  const { data } = useGetDeepQuery()
  if (!boss?.sleeper) return null
  const { id, phaseName, marks } = boss.sleeper
  const nameOf = (unit?: string) => { const one = battle.units.find((other) => other.id === unit && !other.boss); return one ? ` (${one.name})` : '' }
  const notes = data?.sleepers.find((one) => one.id === id)?.notes ?? []
  const plans = foesOf(battle).filter(({ hp, intent }) => hp > 0 && intent)
  return (
    <Modal title={boss.name} onClose={onClose} testId="boss-sheet">
      <div className="sleeper-sheet">
        <h3>{phaseName}</h3>
        <p>{boss.rule}</p>
        <p><strong>{boss.notice}</strong></p>
        {plans.length > 0 && <><h3>What it is up to</h3><ul>{plans.map((unit) => <Plan key={unit.id} unit={unit} />)}</ul></>}
        {marks.length > 0 && <><h3>Signs</h3><ul>{marks.map(({ icon, text, unit }, i) => <li key={i}><img src={sleeperIcon(icon)} alt="" width={24} height={24} /><p>{text}{nameOf(unit)}</p></li>)}</ul></>}
        {notes.length > 0 && (
          <>
            <h3>What you know</h3>
            <ol className="sleeper-notes">{notes.map(({ text, hint }) => <li key={hint} data-known={text !== null}>{text ?? hint}</li>)}</ol>
          </>
        )}
      </div>
    </Modal>
  )
}
