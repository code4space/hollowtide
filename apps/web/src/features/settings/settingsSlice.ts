import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type BattleSpeed = '1x' | '2x' | 'skip'

export interface Settings {
  musicVolume: number
  sfxVolume: number
  musicOn: boolean
  sfxOn: boolean
  muted: boolean
  reducedMotion: boolean
  battleSpeed: BattleSpeed
}

export const SETTINGS_KEY = 'game.settings'

const defaults: Settings = {
  musicVolume: 60, sfxVolume: 50, musicOn: true, sfxOn: true, muted: false, reducedMotion: false, battleSpeed: '1x',
}

export function loadSettings(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }
  } catch {
    return defaults
  }
}

// A switch off plays at zero
export const toMix = ({ musicVolume, sfxVolume, musicOn, sfxOn, muted }: Settings) => ({
  musicVolume: musicOn ? musicVolume : 0,
  sfxVolume: sfxOn ? sfxVolume : 0,
  muted,
})

export const settingsSlice = createSlice({
  name: 'settings',
  initialState: loadSettings,
  reducers: {
    settingsChanged: (state, action: PayloadAction<Partial<Settings>>) => ({ ...state, ...action.payload }),
  },
})

export const { settingsChanged } = settingsSlice.actions
