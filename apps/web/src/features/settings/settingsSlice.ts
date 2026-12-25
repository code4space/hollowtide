import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RosterSort, SortWay } from '@hollowtide/contracts'
import { sortOf, wayOf } from '../roster/sorts'

export type BattleSpeed = '1x' | '2x' | 'skip'

export interface Settings {
  musicVolume: number
  sfxVolume: number
  ambienceVolume: number
  musicOn: boolean
  sfxOn: boolean
  ambienceOn: boolean
  muted: boolean
  reducedMotion: boolean
  battleSpeed: BattleSpeed
  // Order of the Familiars, wherever they are listed
  rosterSort: RosterSort
  rosterWay: SortWay
}

export const SETTINGS_KEY = 'game.settings'

const defaults: Settings = {
  musicVolume: 60, sfxVolume: 50, ambienceVolume: 60, musicOn: true, sfxOn: true, ambienceOn: true,
  muted: false, reducedMotion: false, battleSpeed: '1x', rosterSort: 'newest', rosterWay: 'down',
}

const VOLUMES = ['musicVolume', 'sfxVolume', 'ambienceVolume'] as const
const SWITCHES = ['musicOn', 'sfxOn', 'ambienceOn', 'muted', 'reducedMotion'] as const
const SPEEDS: BattleSpeed[] = ['1x', '2x', 'skip']

/** Settings of any older version, with the gaps filled and nonsense dropped. */
function upgrade(saved: Partial<Record<keyof Settings, unknown>>): Settings {
  const settings = { ...defaults }
  for (const key of VOLUMES) {
    const value = saved[key]
    if (typeof value === 'number' && Number.isFinite(value)) settings[key] = Math.min(100, Math.max(0, value))
  }
  for (const key of SWITCHES) {
    const value = saved[key]
    if (typeof value === 'boolean') settings[key] = value
  }
  settings.battleSpeed = SPEEDS.find((speed) => speed === saved.battleSpeed) ?? defaults.battleSpeed
  settings.rosterSort = sortOf(saved.rosterSort) ?? defaults.rosterSort
  settings.rosterWay = wayOf(saved.rosterWay)
  return settings
}

export function loadSettings(): Settings {
  try {
    return upgrade(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') ?? {})
  } catch {
    return defaults
  }
}

// A switch off plays at zero
export const toMix = ({ musicVolume, sfxVolume, ambienceVolume, musicOn, sfxOn, ambienceOn, muted }: Settings) => ({
  musicVolume: musicOn ? musicVolume : 0,
  sfxVolume: sfxOn ? sfxVolume : 0,
  ambienceVolume: ambienceOn ? ambienceVolume : 0,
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
