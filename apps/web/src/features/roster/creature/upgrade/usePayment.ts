import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'

// A second price is never paid in the same breath
const BREATH_MS = 650

export function usePayment(pay: () => Promise<unknown>, allowed: boolean) {
  const paying = useRef(false)
  const timer = useRef(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function onClick(event: MouseEvent) {
    // The later taps of a double press
    if (!allowed || paying.current || event.detail > 1) return
    paying.current = true
    setBusy(true)
    await pay().catch(() => undefined)
    timer.current = window.setTimeout(() => {
      paying.current = false
      setBusy(false)
    }, BREATH_MS)
  }
  // A held Enter presses again and again
  const onKeyDown = (event: KeyboardEvent) => { if (event.repeat) event.preventDefault() }
  return { busy, press: { onClick: (event: MouseEvent) => void onClick(event), onKeyDown } }
}
