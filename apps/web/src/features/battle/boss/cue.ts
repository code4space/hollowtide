import type { Call } from '../../../audio/names'

// What only a Sleeper does on the stage, one part of a frame
export interface BossCue {
  // Poses by unit, ahead of everything else
  poses?: Record<string, string>
  // The raised blow comes to nothing
  answered?: boolean
  // How far its burst has come
  burst?: number
  // The lead calls out
  cry?: Call
  // It reels while its last health is gone, and sleeps only after that
  moment?: 'wakes' | 'gathers' | 'turns' | 'falls' | 'reels' | 'sinks' | 'sleeps' | 'gloats'
  // For its own props and overlay, and how far it is, 0 to 1
  act?: string
  share?: number
  card?: { over: string; title: string; text?: string }
}
