import type { Call } from './acts'

export interface Voice {
  form: string
  call: Call
  // From -1 on the left to 1 on the right of the screen
  pan: number
  // The other voice of a devoted friend
  own: boolean
}
type Listener = (voice: Voice) => void

let listener: Listener | null = null

// One ear for the whole page. Returns how to stop listening
export function listen(next: Listener): () => void {
  listener = next
  return () => { if (listener === next) listener = null }
}
export const speak = (voice: Voice) => listener?.(voice)
