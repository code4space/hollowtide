import type { ExpeditionView } from '@hollowtide/contracts'
import { formatChance } from '../../../lib/game'
import { Button } from '../../../ui/Button'

export const Choices = ({ expedition, busy, onChoose }: { expedition: ExpeditionView; busy: boolean; onChoose: (id: string) => void }) => (
  <ul className="choices" aria-label="What do you do?">
    {expedition.choices.map(({ id, label, outcomes }) => (
      <li key={id} className="choice">
        <Button tone="blue" disabled={busy} onClick={() => onChoose(id)} data-testid={`choice-${id}`}>{label}</Button>
        <ul>
          {outcomes.map(({ chance, hint }) => (
            <li key={hint}><strong>{formatChance(chance)}</strong> {hint}</li>
          ))}
        </ul>
      </li>
    ))}
  </ul>
)
