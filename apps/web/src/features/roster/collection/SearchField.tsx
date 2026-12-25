import { useEffect, useRef, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { KeyHint } from '../../../ui/KeyCap'

const PAUSE = 220

export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState({ text: value, sent: value })
  // Cleared from outside, so follow
  if (draft.sent !== value) setDraft({ text: value, sent: value })
  const { text } = draft

  useShortcuts({ f: { label: 'Look someone up by name', run: () => input.current?.focus() } }, { title: 'Collection' })
  useEffect(() => {
    if (text === value) return
    const timer = setTimeout(() => {
      setDraft({ text, sent: text })
      onChange(text)
    }, PAUSE)
    return () => clearTimeout(timer)
  })

  function clear() {
    audio.play('select')
    setDraft({ text: '', sent: '' })
    onChange('')
    input.current?.focus()
  }

  return (
    <label className="roost-sieve-search">
      <span className="sr-only">Look someone up by name</span>
      <Icon src={uiIcon('magnifier')} />
      <input
        ref={input}
        type="search"
        placeholder="Name"
        maxLength={24}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => setDraft({ text: event.target.value, sent: draft.sent })}
        data-testid="roster-search"
      />
      {text
        ? <button type="button" className="roost-sieve-wipe" aria-label="Clear the name" onClick={clear} data-testid="roster-search-clear"><Icon src={uiIcon('close')} /></button>
        : <KeyHint name="f" />}
    </label>
  )
}
