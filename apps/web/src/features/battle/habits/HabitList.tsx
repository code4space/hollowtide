import type { QuirkKind } from '@hollowtide/contracts'
import { quirkIcon } from '../../../lib/art'
import './habits.css'

// Which habits wait in a fight, told beforehand
export function HabitList({ quirks }: { quirks?: QuirkKind[] }) {
  if (!quirks?.length) return null
  return (
    <ul className="habits" aria-label="Habits" data-testid="habits">
      {quirks.map(({ id, name, text, answer }) => (
        <li key={id}>
          <img src={quirkIcon(id)} alt="" width={16} height={16} />
          <p><strong>{name}</strong> {text}. <em>{answer}.</em></p>
        </li>
      ))}
    </ul>
  )
}
