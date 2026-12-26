import type { Element, FactView, UnitView } from '@hollowtide/contracts'
import { elementIcon, portraitOf, quirkIcon } from '../../../lib/art'
import { turnsOf } from '../../../lib/game'
import { Bar } from '../../../ui/Bar'
import { Facts } from '../../../ui/Facts'
import { Modal } from '../../../ui/Modal'
import { TypeList } from '../../../ui/TypeBadge'
import { marksOf } from '../stage/unitMarks'

interface AbilityProps { name: string; kind?: string; element: Element | null; facts: FactView[]; wait: string }

const Ability = ({ name, kind, element, facts, wait }: AbilityProps) => (
  <li className="sight-ability" data-kind={kind?.toLowerCase()}>
    <p className="sight-ability-head">
      {element && <img src={elementIcon(element)} alt={element} width={24} height={24} />}
      <b>{name}</b>{kind && <span className="pill">{kind}</span>}
      <small>{wait}</small>
    </p>
    <Facts facts={facts} label={`What ${name} does`} />
  </li>
)

const rests = (rounds: number) => (rounds > 0 ? `Rests ${rounds} ${rounds === 1 ? 'round' : 'rounds'}` : 'No rest needed')

function Abilities({ skills, ultimate }: Pick<UnitView, 'skills' | 'ultimate'>) {
  if (!skills.length) return <p className="muted">Nothing seen yet.</p>
  return (
    <ul className="sight-list" aria-label="Abilities">
      {skills.map(({ id, name, facts, element, cooldown, cooldownLeft, signature }) => (
        <Ability key={id} name={name} kind={signature ? 'Signature' : undefined} element={element} facts={facts} wait={cooldownLeft > 0 ? `Ready in ${cooldownLeft}` : rests(cooldown)} />
      ))}
      {ultimate && <Ability name={ultimate.name} kind="Ultimate" element={ultimate.element} facts={ultimate.facts} wait="At 100 Momentum" />}
    </ul>
  )
}

// Everything known about one creature, in words
export function SightSheet({ unit, onClose }: { unit: UnitView; onClose: () => void }) {
  const { name, level, sprite, role, tier, hp, maxHp, barrier, stats, elements, weakTo, resists, intent, trait, passive, skills, ultimate, quirk } = unit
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
          {quirk && (
            <section className="sight-habit" aria-label="Habit" data-testid="sight-habit">
              <img src={quirkIcon(quirk.id)} alt="" width={16} height={16} />
              <div>
                <h3>{quirk.name}</h3>
                <p>{quirk.text}.</p>
                {quirk.now && <p>Now: <b>{quirk.now}</b></p>}
                <p className="sight-answer">{quirk.answer}.</p>
              </div>
            </section>
          )}
          <h3>Right now</h3>
          {marks.length ? (
            <ul className="sight-list" aria-label="Conditions">
              {marks.map(({ key, icon, label, text, turns }) => (
                <li key={key}>
                  <img src={icon} alt="" width={16} height={16} />
                  <p><b>{label}</b>{turns !== undefined && `, ${turnsOf(turns)}`}: {text}</p>
                </li>
              ))}
            </ul>
          ) : <p className="muted">Nothing unusual.</p>}
          <h3>Abilities</h3>
          <Abilities skills={skills} ultimate={ultimate} />
          <h3>Nature</h3>
          {trait && <p><b>{trait.name}:</b> {trait.description}</p>}
          <p><b>{passive.name}:</b> {passive.description}</p>
        </div>
      </div>
    </Modal>
  )
}
