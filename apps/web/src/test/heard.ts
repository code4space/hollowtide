import { vi } from 'vitest'
import { audio, type GamePart, type PlayOptions, type TrackName } from '../audio/AudioManager'

export interface Heard extends PlayOptions {
  name: string
  kind: 'sound' | 'jingle' | 'loop'
  /** Milliseconds since the recorder began, its delay included. */
  at: number
  /** When it was cut short, or let go. */
  stopped: number | null
  /** What a loop was told, in order. */
  paces: number[]
}

/** Writes down what is asked of the audio manager, and when. */
export function listen() {
  const began = performance.now()
  const now = () => performance.now() - began
  const heard: Heard[] = []
  const tracks: (TrackName | null)[] = []
  const parts: GamePart[] = []
  const note = (kind: Heard['kind'], name: string, options: PlayOptions = {}) => {
    const one: Heard = { ...options, kind, name, at: now() + (options.delay ?? 0), stopped: null, paces: [] }
    heard.push(one)
    return { stop: () => { one.stopped ??= now() }, pace: (share: number) => { one.paces.push(share) } }
  }
  vi.spyOn(audio, 'play').mockImplementation((name, options) => note('sound', name, options))
  vi.spyOn(audio, 'jingle').mockImplementation((name) => note('jingle', name))
  vi.spyOn(audio, 'loop').mockImplementation((name) => note('loop', name))
  vi.spyOn(audio, 'setTrack').mockImplementation((name) => { tracks.push(name) })
  vi.spyOn(audio, 'prepareFor').mockImplementation((part) => { parts.push(part) })
  const all = (name: string) => heard.filter((one) => one.name === name)
  return {
    heard, tracks, parts, all,
    names: () => heard.map(({ name }) => name),
    count: (name: string) => all(name).length,
    /** Loops that nobody has let go yet. */
    looping: () => heard.filter(({ kind, stopped }) => kind === 'loop' && stopped === null).map(({ name }) => name),
    forget: () => { heard.length = 0 },
  }
}
