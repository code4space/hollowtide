import { useState } from 'react'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'
import { toast } from '../../../ui/toast'
import { Moment } from './Moment'

// A code that is shown this once, for somebody else
export function CodeSheet({ title, code, until, text, onClose }: { title: string; code: string; until: string; text: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      toast('Copying did not work. Write it down instead.', { tone: 'bad' })
    }
  }
  return (
    <Modal title={title} onClose={onClose} testId="code-sheet">
      <p className="slot adm-code"><code data-testid="issued-code">{code}</code></p>
      <p>{text}</p>
      <p className="alert">It is shown only now, and works once until <Moment at={until} exact />. Hand it over where nobody else can read it.</p>
      <div className="adm-sheet-acts">
        <Button icon={copied ? uiIcon('check') : undefined} onClick={() => void copy()} data-testid="code-copy">{copied ? 'Copied' : 'Copy it'}</Button>
        <Button weight="primary" onClick={onClose} data-testid="code-done">Done</Button>
      </div>
    </Modal>
  )
}
