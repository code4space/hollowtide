import type { AlmanacPage, SkillSlot, SkillTarget } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'

const SLOTS: Record<SkillSlot, string> = { knack: 'Knack', element: 'Element skill', signature: 'Signature' }
const TARGETS: Record<SkillTarget, string> = { enemy: 'One foe', ally: 'One ally', self: 'Itself', team: 'Your team', foes: 'All foes' }

export function Abilities({ skills, ultimate, trait, passive }: Pick<AlmanacPage, 'skills' | 'ultimate' | 'trait' | 'passive'>) {
  if (!skills && !ultimate && !trait && !passive) return null
  const always = [{ kind: 'Trait', ...trait }, { kind: 'Role gift', ...passive }].filter(({ name }) => name)
  return (
    <section className="passage" data-testid="almanac-abilities">
      <h3>Abilities</h3>
      <ul className="book-abilities">
        {skills?.map(({ slot, name, description, element, target, anyone, cooldown, facts }) => (
          <li key={slot} className="book-ability" data-element={element ?? undefined}>
            <span className="book-ability-mark"><Icon src={element ? elementIcon(element) : uiIcon('paw')} label={element ?? ''} /></span>
            <div>
              <h4>{name} <small>{SLOTS[slot]}</small></h4>
              <p>{description}</p>
              <Facts facts={facts} size="small" />
              <p className="book-ability-facts"><span><Icon src={uiIcon('target')} /> {anyone ? 'Anyone' : TARGETS[target]}</span><span><Icon src={uiIcon('clock')} /> {cooldown > 0 ? `Rests ${cooldown} ${cooldown === 1 ? 'round' : 'rounds'}` : 'No rest needed'}</span></p>
            </div>
          </li>
        ))}
        {ultimate && (
          <li className="book-ability" data-element={ultimate.element ?? undefined}>
            <span className="book-ability-mark"><Icon src={ultimate.element ? elementIcon(ultimate.element) : uiIcon('seal')} label={ultimate.element ?? ''} /></span>
            <div>
              <h4>{ultimate.name} <small>Ultimate</small></h4>
              <p>{ultimate.description}</p>
              <Facts facts={ultimate.facts} size="small" />
            </div>
          </li>
        )}
        {always.map(({ kind, name, description }) => (
          <li key={kind} className="book-ability">
            <span className="book-ability-mark"><Icon src={uiIcon('seal')} /></span>
            <div>
              <h4>{name} <small>{kind}, always on</small></h4>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
