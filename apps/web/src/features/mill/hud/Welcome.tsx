import { useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import { useBack, useShortcuts } from '../../../input'
import { personOf } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { useHush } from '../../guide/hush'
import { WELCOME } from '../words'

// Moth says three things, once
export function Welcome({ onDone }: { onDone: () => void }) {
  const [line, setLine] = useState(0)
  const last = line === WELCOME.length - 1
  function goOn() {
    audio.play('page')
    if (last) onDone()
    else setLine(line + 1)
  }
  useHush(true)
  useBack(onDone)
  useShortcuts({ Enter: { label: 'Listen on', run: goOn }, Space: goOn }, { title: 'The Tide Mill' })
  return (
    <div className="mill-welcome" data-testid="mill-welcome">
      <div className="pixel">
        <img src={personOf('moth')} alt="" width={96} height={96} />
        <div aria-live="polite">
          <strong>Moth</strong>
          <p key={line}>{WELCOME[line]}</p>
        </div>
        <Button tone="orange" size="small" hint="Enter" onClick={goOn} autoFocus data-testid="mill-welcome-next">{last ? 'Look around' : 'Go on'}</Button>
      </div>
    </div>
  )
}
