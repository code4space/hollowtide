import type { BattleView, UnitView } from '@hollowtide/contracts'
import { conditionIcon, elementIcon, iconOf, statIcon, uiIcon } from '../../../lib/art'
import { Tooltip } from '../../../ui/Tooltip'
import { intentTargets, isAsleep } from './intentTargets'

const DANGER = { low: { level: 1, word: 'a light move' }, medium: { level: 2, word: 'a solid hit' }, high: { level: 3, word: 'a heavy hit' } }

function intentIcon(unit: UnitView, label: string) {
  const element = unit.skills.find((skill) => skill.name === label)?.element
  if (element) return elementIcon(element)
  if (label === unit.ultimate?.name) return statIcon('star')
  return statIcon(label === 'Attack' ? 'atk' : label === 'Guard' ? 'def' : 'power')
}

function Resting({ unit }: { unit: UnitView }) {
  if (!unit.broken && !isAsleep(unit)) return null
  return (
    <p className="intent intent-rest">
      <img src={unit.broken ? '/icons/condition/broken.png' : conditionIcon('sleep')} alt="" width={16} height={16} />
      {unit.broken ? 'Reeling' : 'Asleep'}
    </p>
  )
}

export function Intent({ battle, unit }: { battle: BattleView; unit: UnitView }) {
  const { intent } = unit
  if (unit.hp <= 0) return null
  if (!intent || isAsleep(unit)) return <Resting unit={unit} />
  if (intent.unsure) return (
    <Tooltip tip={<><b>{intent.label}</b><br />Its plan fell through. It chooses again on its turn.</>}>
      <p className="intent intent-rest"><img src={uiIcon('dots')} alt="" width={16} height={16} />{intent.label}</p>
    </Tooltip>
  )
  const targets = intentTargets(battle, unit)
  const { level, word } = DANGER[intent.danger]
  const [first] = targets
  const aim = targets.length > 1 ? 'your whole team' : first && first.id !== unit.id ? first.name : null
  const skill = unit.skills.find(({ name }) => name === intent.label)
  return (
    <Tooltip tip={<><b>{intent.label}</b><br />{skill?.description ?? 'A plain move.'}<br />Next turn: {word}{aim && ` on ${aim}`}.</>}>
      <p key={`${intent.label} ${aim}`} className="intent" data-danger={intent.danger}>
        <span className="intent-icon">
          <img src={intentIcon(unit, intent.label)} alt="Next:" width={16} height={16} />
        </span>
        <span className="intent-name">{intent.label}</span>
        <span className="intent-level" role="img" aria-label={`, ${word}`}>
          {[1, 2, 3].map((step) => <i key={step} data-on={step <= level} />)}
        </span>
        {aim && (
          <span className="intent-aim">
            {targets.length > 1 ? <img src={uiIcon('target')} alt="on your whole team" width={24} height={24} /> : <img src={iconOf(first!.sprite)} alt={`on ${aim}`} width={24} height={24} />}
          </span>
        )}
      </p>
    </Tooltip>
  )
}
