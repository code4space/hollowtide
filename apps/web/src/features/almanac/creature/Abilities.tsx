import type { AlmanacPage, SkillSlot, SkillTarget } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'

const SLOTS: Record<SkillSlot, string> = { knack: 'Knack', element: 'Element skill', signature: 'Signature' }
const TARGETS: Record<SkillTarget, string> = { enemy: 'One foe', ally: 'One ally', self: 'Itself', team: 'Your team', foes: 'All foes' }

export function Abilities({ skills, trait, passive }: Pick<AlmanacPage, 'skills' | 'trait' | 'passive'>) {
  if (!skills && !trait && !passive) return null
  const always = [{ kind: 'Trait', ...trait }, { kind: 'Role gift', ...passive }].filter(({ name }) => name)
  return (
    <section className="passage" data-testid="almanac-abilities">
      <h3>Abilities</h3>
      <ul className="book-abilities">
        {skills?.map(({ slot, name, description, element, target, anyone, cooldown }) => (
          <li key={slot} className="book-ability" data-element={element ?? undefined}>
            <span className="book-ability-mark"><Icon src={element ? elementIcon(element) : uiIcon('paw')} label={element ?? ''} /></span>
            <div>
              <h4>{name} <small>{SLOTS[slot]}</small></h4>
              <p>{description}</p>
              <p className="book-ability-facts"><span><Icon src={uiIcon('target')} /> {anyone ? 'Anyone' : TARGETS[target]}</span><span><Icon src={uiIcon('clock')} /> {cooldown > 0 ? `Rests ${cooldown} ${cooldown === 1 ? 'round' : 'rounds'}` : 'No rest needed'}</span></p>
            </div>
          </li>
        ))}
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
