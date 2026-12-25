import type { UnitView } from '@hollowtide/contracts'
import { itemIcon } from '../../../lib/art'
import type { Deck } from './useDeck'

export function ItemTray({ items, deck }: { items: UnitView['items']; deck: Deck }) {
  return (
    <div className="tray" role="group" aria-label="Items">
      {items.map(({ id, name, description }, index) => (
        <button
          key={`${id}${index}`}
          type="button"
          className="tray-item"
          data-item={id}
          data-on={deck.state.target === id}
          data-testid={`command-item-${id}`}
          onPointerMove={(event) => event.pointerType === 'mouse' && deck.pointItem(id)}
          onFocus={() => deck.pointItem(id)}
          onClick={() => deck.spend(id)}
        >
          <img src={itemIcon(id)} alt="" width={24} height={24} />
          <span>
            <strong>{name}</strong>
            <small>{description}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
