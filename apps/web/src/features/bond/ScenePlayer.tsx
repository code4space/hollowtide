import { useEffect, useRef, useState } from 'react'
import type { SceneView, SpeciesView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { ErrorAlert } from '../../ui/states'
import { Story } from '../../ui/Story'
import { Diorama } from '../diorama'
import './scene.css'

interface Props {
  scene: SceneView
  species: SpeciesView
  error?: unknown
  // Once, when the last line of a new scene is read
  onSeen: () => void
  onClose: () => void
}

export function ScenePlayer({ scene, species, error, onSeen, onClose }: Props) {
  const lines = scene.lines ?? []
  const [shown, setShown] = useState(1)
  const over = shown >= lines.length
  const told = useRef(scene.seen)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!over || told.current) return
    told.current = true
    onSeen()
  })
  // Chromium answers with a promise
  useEffect(() => void end.current?.scrollIntoView?.({ block: 'nearest' }), [shown])

  function reveal(count: number) {
    audio.play('page')
    setShown(count)
  }

  return (
    <Modal title={scene.title} width="wide" onClose={onClose} testId="scene-player">
      <Diorama className="bond-stage" element={species.elements[0]!} sprite={species.sprite} label={species.name} />
      <div className="bond-script" aria-live="polite"><Story lines={lines.slice(0, shown)} /></div>
      <ErrorAlert error={error} />
      <div className="bond-script-foot" ref={end}>
        {!over && <Button weight="quiet" size="small" onClick={() => reveal(lines.length)} data-testid="scene-all">Read it all</Button>}
        {over && error !== undefined && <Button icon={uiIcon('refresh')} onClick={onSeen} data-testid="scene-retry">Try again</Button>}
        <Button weight="primary" data-focus-first onClick={over ? onClose : () => reveal(shown + 1)} data-testid="scene-next">{over ? 'Back to it' : 'Go on'}</Button>
      </div>
    </Modal>
  )
}
