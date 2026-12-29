import type { MillView } from '@hollowtide/contracts'
import { resourceIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'

interface Props { mill: MillView; canRaise: boolean; onRaise: () => void; onRead: () => void }

// The name of the house, and what else can be done here
export function Plate({ mill, canRaise, onRaise, onRead }: Props) {
  const owned = mill.books.reduce((sum, book) => sum + book.owned, 0)
  return (
    <header className="mill-plate">
      <p className="sign">The Tide Mill <small>Level {mill.level}</small></p>
      <div className="mill-plate-ways">
        {mill.upgrade && (
          <Button tone="dark" size="small" icon={uiIcon('chevronUp')} hint="m" onClick={onRaise} data-ready={canRaise || undefined} data-testid="mill-raise-open">
            Mend{canRaise && <span className="sr-only">, you have everything it takes</span>}
          </Button>
        )}
        <Button tone="dark" size="small" icon={resourceIcon('log')} hint="b" onClick={onRead} data-testid="mill-books-open">
          Books <span className="num">{owned}</span>
        </Button>
      </div>
    </header>
  )
}
