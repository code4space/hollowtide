import type { BattleView, UnitView } from '@hollowtide/contracts'
import { useGetDeepQuery } from '../../../../api/endpoints'
import { iconOf, sleeperIcon } from '../../../../lib/art'
import { Modal } from '../../../../ui/Modal'
import { marksOf } from '../../stage/unitMarks'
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

// The small icons of the bar, with their words
function Conditions({ unit }: { unit: UnitView }) {
  const conditions = marksOf(unit)
  if (!conditions.length) return null
  return (
    <>
      <h3>On it now</h3>
      <ul data-testid="sheet-conditions">{conditions.map((mark) => <li key={mark.key}><img src={mark.icon} alt="" width={24} height={24} /><p><strong>{mark.label}{mark.held && `, ${mark.held.words}`}.</strong> {mark.text}</p></li>)}</ul>
    </>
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
  const foes = foesOf(battle)
  const plans = foes.filter(({ hp, intent }) => hp > 0 && intent)
  return (
    <Modal title={boss.name} onClose={onClose} testId="boss-sheet">
      <div className="sleeper-sheet">
        <h3>{phaseName}</h3>
        <p>{boss.rule}</p>
        <p><strong>{boss.notice}</strong></p>
        {plans.length > 0 && <><h3>What it is up to</h3><ul>{plans.map((unit) => <Plan key={unit.id} unit={unit} />)}</ul></>}
        {foes[0] && <Conditions unit={foes[0]} />}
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
