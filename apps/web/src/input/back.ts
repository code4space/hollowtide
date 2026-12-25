import { useEffect, useRef, useState, type RefObject } from 'react'
import { audio } from '../audio/AudioManager'
import { isOnTop, useLayer } from './layer'
import { topDialog } from './reach'

// Return false to let the next one answer
export type BackHandler = () => boolean | void

interface Entry {
  order: number
  layer: RefObject<HTMLElement | null> | null
  run: RefObject<BackHandler | null>
}

let entries: Entry[] = []
let count = 0

// Pass null while there is nothing to step back from
export function useBack(handler: BackHandler | null) {
  // parents render first, so inner ones count higher
  const [order] = useState(() => ++count)
  const layer = useLayer()
  const run = useRef(handler)
  const active = handler !== null
  useEffect(() => {
    run.current = handler
  })
  useEffect(() => {
    if (!active) return
    const entry: Entry = { order, layer, run }
    entries = [...entries, entry].sort((a, b) => b.order - a.order)
    return () => {
      entries = entries.filter((other) => other !== entry)
    }
  }, [active, layer, order])
}

function closeDialog(dialog: HTMLElement) {
  if (dialog.dispatchEvent(new Event('cancel', { cancelable: true })) && dialog instanceof HTMLDialogElement) dialog.close?.()
}

export function goBack(): boolean {
  for (const { layer, run } of entries) if (isOnTop(layer) && run.current && run.current() !== false) return true
  const dialog = topDialog()
  if (dialog) {
    closeDialog(dialog)
    return true
  }
  const button = document.querySelector<HTMLElement>('[data-back], [data-testid="nav-back"]')
  if (button instanceof HTMLAnchorElement) audio.play('click')
  button?.click()
  return Boolean(button)
}
