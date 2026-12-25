import { describe, expect, it } from 'vitest'
import { loadSettings, SETTINGS_KEY, toMix } from './settingsSlice'

describe('settings', () => {
  it('keeps old stored settings and switches both channels on', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 15, muted: true }))
    expect(loadSettings()).toMatchObject({ musicVolume: 15, muted: true, musicOn: true, sfxOn: true })
  })

  it('plays a switched off channel at zero', () => {
    const settings = { ...loadSettings(), musicOn: false }
    expect(toMix(settings)).toEqual({ musicVolume: 0, sfxVolume: 50, muted: false })
  })
})
