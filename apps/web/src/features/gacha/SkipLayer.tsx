import { useEffect, useRef } from 'react'

// Covers the page, so any tap or key ends the wait
export function SkipLayer({ onSkip, testId }: { onSkip: () => void; testId: string }) {
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const before = document.activeElement
    button.current?.focus({ preventScroll: true })
    // The next search is one key away again
    return () => { if (before instanceof HTMLElement && before.isConnected) requestAnimationFrame(() => before.focus({ preventScroll: true })) }
  }, [])

  return (
    <button ref={button} type="button" className="skip-layer" data-own-focus onClick={onSkip} data-testid={testId}>
      <span className="pill">Tap to skip</span>
    </button>
  )
}
