import { audio, ultimateBeats } from '../../audio/AudioManager'
import type { Frame } from './frame'

const PAN = 0.2

// The first blow is heard when it is seen. Returns how to break it off
export function playScore({ battle, score }: Frame, pace: number): () => void {
  if (!score) return () => {}
  const { rise, blows } = ultimateBeats(score.id)
  const pan = battle.units.find(({ id }) => id === score.by)?.side === 1 ? PAN : -PAN
  const strikeAt = Math.max(0, score.blowAt / pace - (blows[0] ?? 0) * 1000)
  const playing = [
    audio.playUltimate(score.id, 'rise', { pan, delay: Math.max(0, strikeAt - rise * 1000) }),
    audio.playUltimate(score.id, 'strike', { pan, delay: strikeAt }),
  ]
  return () => playing.forEach((voice) => voice.stop())
}
