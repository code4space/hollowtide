/** Keeps the clips used last, up to a budget in seconds of one channel. */
export class ClipCache {
  private readonly clips = new Map<string, AudioBuffer>()
  private used = 0

  constructor(private readonly budget: number) {}

  get seconds() {
    return this.used
  }

  has(key: string) {
    return this.clips.has(key)
  }

  get(key: string) {
    const clip = this.clips.get(key)
    if (clip) {
      this.clips.delete(key)
      this.clips.set(key, clip)
    }
    return clip
  }

  add(key: string, clip: AudioBuffer) {
    this.remove(key)
    this.clips.set(key, clip)
    this.used += cost(clip)
    for (const oldest of this.clips.keys()) {
      if (this.used <= this.budget || oldest === key) break
      this.remove(oldest)
    }
  }

  private remove(key: string) {
    const clip = this.clips.get(key)
    if (!clip) return
    this.clips.delete(key)
    this.used -= cost(clip)
  }
}

export const cost = ({ duration, numberOfChannels }: AudioBuffer) => duration * numberOfChannels
