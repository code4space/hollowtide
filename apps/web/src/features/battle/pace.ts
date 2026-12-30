import { createContext, useContext } from 'react'
import type { BattleSpeed } from '../settings/settingsSlice'

export const paceOf = (speed: BattleSpeed) => (speed === '2x' ? 2 : 1)
// How many times faster than usual this stage plays
export const Pace = createContext(1)
export const usePace = () => useContext(Pace)
