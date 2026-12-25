import { useState } from 'react'
import { keepsakeIcon } from '../../lib/art'
import { Button } from '../Button'
import { Modal } from '../Modal'
import { EmptyState, ErrorAlert, ErrorState, Skeleton } from '../states'
import { toast } from '../toast'
import { Example } from './Example'

const LINES = Array.from({ length: 14 }, (_, index) => index)

export function Messages() {
  const [open, setOpen] = useState<'normal' | 'wide' | null>(null)
  return (
    <div className="gallery-grid">
      <Example code='<EmptyState title picture="nest">'>
        <EmptyState title="Your pages are empty" picture="nest">
          <p>Someone out there would like to meet you.</p>
        </EmptyState>
      </Example>
      <Example code='<ErrorState error onRetry />'>
        <ErrorState error={{ status: 'FETCH_ERROR' }} onRetry={() => toast('Tried again')} />
      </Example>
      <Example code='<Modal title width="wide" onClose>'>
        <Button onClick={() => setOpen('normal')}>Sheet</Button>
        <Button onClick={() => setOpen('wide')}>Wide sheet</Button>
      </Example>
      <Example code='toast("Saved", { icon, tone: "good" })'>
        <Button onClick={() => toast('A Bell Shard, still warm', { icon: keepsakeIcon('bell'), tone: 'good' })}>Good news</Button>
        <Button onClick={() => toast('The line went quiet', { tone: 'bad' })}>Bad news</Button>
      </Example>
      <Example code='<ErrorAlert error />, <Skeleton height={48} />'>
        <ErrorAlert error={{ status: 'FETCH_ERROR' }} />
        <Skeleton height={48} />
      </Example>
      {open && (
        <Modal title="Captain's notes" width={open} onClose={() => setOpen(null)}>
          {LINES.map((line) => (
            <p key={line}>Day {line + 1}. The water stood still again, and nobody on the quay said a word about it.</p>
          ))}
          <Button weight="primary" onClick={() => setOpen(null)}>Fold it up</Button>
        </Modal>
      )}
    </div>
  )
}
