import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { BattleStep, StartSleeperBody } from '@hollowtide/contracts'

interface BattleState {
  // First step awaiting its playback
  opening: BattleStep | null
  // Creature ids of the last arena team
  lastTeam: string[] | null
  // How it last went down to a Sleeper
  lastDive: StartSleeperBody | null
}

export const battleSlice = createSlice({
  name: 'battle',
  initialState: { opening: null, lastTeam: null, lastDive: null } as BattleState,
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
    diveSent: (state, action: PayloadAction<StartSleeperBody>) => {
      state.lastDive = action.payload
    },
  },
})

export const { battleStarted, openingConsumed, teamSent, diveSent } = battleSlice.actions
