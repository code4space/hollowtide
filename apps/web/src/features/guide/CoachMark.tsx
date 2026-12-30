import { useBack } from '../../input'
import { Button } from '../../ui/Button'
import type { Hint } from './hints'
import { Pointer } from './Pointer'
import { targetOf } from './target'

export function CoachMark({ hint: { key, title, text }, onDone }: { hint: Hint; onDone: () => void }) {
  useBack(onDone)
  return (
    <Pointer find={() => targetOf(key)} label="A hint" testId="coach-mark" hint={key}>
      <strong>{title}</strong>
      <p>{text}</p>
      <Button size="small" tone="yellow" onClick={onDone} data-testid="coach-done">Got it</Button>
    </Pointer>
  )
}
