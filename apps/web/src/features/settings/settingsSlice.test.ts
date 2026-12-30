import { describe, expect, it } from 'vitest'
import { loadSettings, SETTINGS_KEY, toMix } from './settingsSlice'

describe('settings', () => {
  it('keeps old stored settings and switches every channel on', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 15, muted: true }))
    expect(loadSettings()).toMatchObject({ musicVolume: 15, muted: true, musicOn: true, sfxOn: true, ambienceOn: true, ambienceVolume: 60 })
  })

  it('drops stored values that make no sense', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 400, sfxVolume: 'loud', ambienceVolume: null, ambienceOn: 0, battleSpeed: '9x', sfxOn: false, gone: 1 }))
    const settings = loadSettings()
    expect(settings).toMatchObject({ musicVolume: 100, sfxVolume: 50, ambienceVolume: 60, ambienceOn: true, battleSpeed: '1x', sfxOn: false })
    expect(settings).not.toHaveProperty('gone')
  })

  it.each(['null', '[]', '7', '{broken'])('survives %s in storage', (stored) => {
    localStorage.setItem(SETTINGS_KEY, stored)
    expect(loadSettings()).toMatchObject({ musicVolume: 60, ambienceVolume: 60, muted: false })
  })

  it('plays a switched off channel at zero', () => {
    const settings = { ...loadSettings(), musicOn: false }
    expect(toMix(settings)).toEqual({ musicVolume: 0, sfxVolume: 50, ambienceVolume: 60, muted: false })
    expect(toMix({ ...settings, ambienceOn: false }).ambienceVolume).toBe(0)
  })
})
