import { useState } from 'react'
import { uiIcon } from '../lib/art'
import { Button } from './Button'
import { toast } from './toast'
import './codes.css'

const asText = (username: string, codes: readonly string[]) => [
  `Hollowtide recovery codes for ${username}`, '', ...codes, '',
  'Each code works once. With one of them you can choose a new password.', 'Anybody who has them can take the account, so show them to nobody.', '',
].join('\r\n')

function saveFile(username: string, codes: readonly string[]) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([asText(username, codes)], { type: 'text/plain' }))
  link.download = `hollowtide-codes-${username}.txt`
  link.click()
  URL.revokeObjectURL(link.href)
}

export function CodeList({ username, codes }: { username: string; codes: readonly string[] }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(asText(username, codes))
      setCopied(true)
    } catch {
      toast('Copying did not work. Write them down instead.', { tone: 'bad' })
    }
  }

  return (
    <div className="codes">
      <ol className="codes-list" aria-label="Recovery codes" data-testid="recovery-codes">
        {codes.map((code) => <li key={code} className="slot"><code>{code}</code></li>)}
      </ol>
      <div className="codes-tools">
        <Button size="small" icon={copied ? uiIcon('check') : undefined} onClick={() => void copy()} data-testid="codes-copy">{copied ? 'Copied' : 'Copy them'}</Button>
        <Button size="small" icon={uiIcon('scroll')} onClick={() => saveFile(username, codes)} data-testid="codes-save">Save as a file</Button>
      </div>
    </div>
  )
}
