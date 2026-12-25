import { KeyCap } from '../ui/KeyCap'
import type { ShortcutGroup } from './shortcuts'

const BASIC_KEYS: { keys: string[]; label: string }[] = [
  { keys: ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], label: 'Move' },
  { keys: ['w', 'a', 's', 'd'], label: 'Move, for the left hand' },
  { keys: ['Enter', 'Space'], label: 'Choose' },
  { keys: ['Escape', 'Backspace'], label: 'Go back or close' },
  { keys: ['?'], label: 'Show these keys' },
]

const Line = ({ keys, label }: { keys: string[]; label: string }) => (
  <div className="key-line">
    <dt>
      {keys.map((key) => (
        <KeyCap key={key} name={key} />
      ))}
    </dt>
    <dd>{label}</dd>
  </div>
)

export function KeyList({ groups = [] }: { groups?: ShortcutGroup[] }) {
  return (
    <div className="key-groups">
      {groups.map(({ title, keys }) => (
        <section key={title}>
          <h3>{title}</h3>
          <dl>
            {keys.map(({ key, label }) => (
              <Line key={key} keys={[key]} label={label} />
            ))}
          </dl>
        </section>
      ))}
      <section>
        {groups.length > 0 && <h3>Everywhere</h3>}
        <dl>
          {BASIC_KEYS.map((line) => (
            <Line key={line.label} {...line} />
          ))}
        </dl>
      </section>
    </div>
  )
}
