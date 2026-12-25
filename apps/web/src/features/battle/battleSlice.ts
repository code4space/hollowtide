import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { BattleStep } from '@hollowtide/contracts'

interface BattleState {
  // First step awaiting its playback
  opening: BattleStep | null
  // Creature ids of the last arena team
  lastTeam: string[] | null
}

export const battleSlice = createSlice({
  name: 'battle',
  initialState: { opening: null, lastTeam: null } as BattleState,
  reducers: {
    battleStarted: (state, action: PayloadAction<BattleStep>) => {
      state.opening = action.payload
    },
    openingConsumed: (state) => {
      state.opening = null
    },
    teamSent: (state, action: PayloadAction<string[]>) => {
      state.lastTeam = action.payload
    },
  },
})

export const { battleStarted, openingConsumed, teamSent } = battleSlice.actions
