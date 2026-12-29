import { useEffect, useState } from 'react'
import { audio, type JingleName, type Loop, type PlayOptions, type SoundName, type Voice } from './AudioManager.ts'

const CUT = 0.12
const LEAVES = 0.25
const THEME_LEAVES = 0.5

/** The sounds of one picture. They end with it. */
export class OwnSounds {
  private sounds: Voice[] = []
  private theme: Voice | null = null

  play(name: SoundName, options?: PlayOptions) {
    this.sounds.push(audio.play(name, options))
  }

  loop(name: SoundName): Loop {
    const loop = audio.loop(name)
    this.sounds.push(loop)
    return loop
  }

  jingle(name: JingleName) {
    this.theme?.stop(CUT)
    this.theme = audio.jingle(name)
  }

  /** The picture jumps ahead. Only a theme rings on. */
  cut(fade = CUT) {
    for (const sound of this.sounds) sound.stop(fade)
    this.sounds = []
  }

  stop() {
    this.cut(LEAVES)
    this.theme?.stop(THEME_LEAVES)
    this.theme = null
  }
}

export function useOwnSounds() {
  const [own] = useState(() => new OwnSounds())
  useEffect(() => () => own.stop(), [own])
  return own
}
