import type { UnitView } from '@hollowtide/contracts'
import { elementIcon, portraitOf } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Modal } from '../../../ui/Modal'
import { TypeList } from '../../../ui/TypeBadge'
import { marksOf } from '../stage/unitMarks'

function Abilities({ skills, finisher }: Pick<UnitView, 'skills' | 'finisher'>) {
  if (!skills.length) return <p className="muted">Nothing seen yet.</p>
  return (
    <ul className="sight-list" aria-label="Abilities">
      {skills.map(({ id, name, description, element, cooldownLeft, signature }) => (
        <li key={id}>
          {element && <img src={elementIcon(element)} alt={element} width={24} height={24} />}
          <p>
            <b>{name}</b>{signature && ' (Signature)'}{cooldownLeft > 0 && `, ready in ${cooldownLeft}`}
            <br />{description}
          </p>
        </li>
      ))}
      {finisher && <li><p><b>{finisher.name}</b> (Finisher)<br />{finisher.description}</p></li>}
    </ul>
  )
}

// Everything known about one creature, in words
export function SightSheet({ unit, onClose }: { unit: UnitView; onClose: () => void }) {
  const { name, level, sprite, role, tier, hp, maxHp, barrier, stats, elements, weakTo, resists, intent, trait, passive, skills, finisher } = unit
  const marks = marksOf(unit)
  return (
    <Modal title={`Lv.${level} ${name}`} onClose={onClose} testId="sight-sheet" width="wide">
      <div className="sight">
        <div className="sight-who">
          <img src={portraitOf(sprite)} alt="" width={144} height={144} />
          <p>{role}, tier {tier}</p>
          <Bar label={`${name} HP`} kind="hp" value={hp} max={maxHp} />
          <p className="num">{hp}/{maxHp} HP{barrier > 0 && `, barrier ${barrier}`}</p>
          <dl className="sight-stats">
            <div><dt>Atk</dt><dd>{stats.atk}</dd></div>
            <div><dt>Def</dt><dd>{stats.def}</dd></div>
            <div><dt>Spd</dt><dd>{stats.spd}</dd></div>
          </dl>
        </div>
        <div className="sight-what">
          <div className="sight-types">
            <TypeList elements={elements} label="Element" />
            <TypeList elements={weakTo} label="Weak to" />
            <TypeList elements={resists} label="Resists" />
          </div>
          {intent && <p>Next turn: <b>{intent.label}</b></p>}
          <h3>Right now</h3>
          {marks.length ? (
            <ul className="sight-list" aria-label="Conditions">
              {marks.map(({ key, icon, label, text, turns }) => (
                <li key={key}>
                  <img src={icon} alt="" width={16} height={16} />
                  <p><b>{label}</b>{turns !== undefined && `, ${turns} turns`}: {text}</p>
                </li>
              ))}
            </ul>
          ) : <p className="muted">Nothing unusual.</p>}
          <h3>Abilities</h3>
          <Abilities skills={skills} finisher={finisher} />
          <h3>Nature</h3>
          {trait && <p><b>{trait.name}:</b> {trait.description}</p>}
          <p><b>{passive.name}:</b> {passive.description}</p>
        </div>
      </div>
    </Modal>
  )
}
