import { useEffect, useRef } from 'react'

// Covers the page below its header, so any tap or key ends the wait
export function SkipLayer({ onSkip, testId }: { onSkip: () => void; testId: string }) {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => button.current?.focus({ preventScroll: true }), [])
  return (
    <div data-focus-scope>
      <button ref={button} type="button" className="skip-layer" data-own-focus onClick={onSkip} data-testid={testId}>
        <span className="pill">Tap to skip</span>
      </button>
    </div>
  )
}
