import type { Element } from '@hollowtide/contracts'
import { elementIcon } from '../lib/art'
import { Icon } from './Icon'

export function TypeBadge({ element }: { element: Element }) {
  return (
    <span className="type-badge" data-element={element}>
      <Icon src={elementIcon(element)} size={16} />
      {element}
    </span>
  )
}

export function TypeList({ elements, label }: { elements: Element[]; label?: string }) {
  return (
    <span className="row" style={{ gap: 6 }}>
      {label && <strong>{label}</strong>}
      {elements.length ? elements.map((element) => <TypeBadge key={element} element={element} />) : 'none'}
    </span>
  )
}
