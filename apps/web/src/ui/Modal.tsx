import { useEffect, useId, useRef, type ReactNode } from 'react'
import { audio } from '../audio/AudioManager'
import { Layer } from '../input/layer'
import { uiIcon } from '../lib/art'
import { Button } from './Button'
import { Icon } from './Icon'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  testId?: string
  // A stage fills the screen, full leaves a rim
  width?: 'normal' | 'wide' | 'full' | 'stage'
}

export function Modal({ title, onClose, children, testId, width = 'normal' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const close = () => {
    audio.play('shut')
    onClose()
  }

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement as HTMLElement | null
    if (dialog && !dialog.open) {
      if (dialog.showModal) dialog.showModal()
      else dialog.setAttribute('open', '')
      audio.play('open')
      dialog.querySelector<HTMLElement>('[data-focus-first]')?.focus()
    }
    return () => {
      dialog?.close?.()
      opener?.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="modal"
      data-width={width}
      aria-labelledby={titleId}
      data-testid={testId}
      onCancel={(event) => {
        // React passes it on to the sheet around it
        if (event.target !== ref.current) return
        event.preventDefault()
        close()
      }}
      onClick={(event) => event.target === ref.current && close()}
    >
      <Layer value={ref}>
        <div className="pixel">
          <header className="modal-head">
            <h2 id={titleId}>{title}</h2>
            <Button tone="dark" onClick={close} data-testid="modal-close">
              <Icon src={uiIcon('close')} />
              Close
            </Button>
          </header>
          <div className="modal-body panel">{children}</div>
        </div>
      </Layer>
    </dialog>
  )
}
