import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { BattleStep, Stance, StartSleeperBody, TrialBody } from '@hollowtide/contracts'
import { api } from '../../api/endpoints'
import { signedOut } from '../../api/session'

// How the player likes the first mate, until the page is closed
export interface MateHabit {
  stance: Stance
  // Takes the wheel by itself in ordinary fights
  keeps: boolean
  // The fight in which the player wanted it back
  offFor: string | null
}
export type Trial = TrialBody & { id: string }

interface BattleState {
  // First step awaiting its playback
  opening: BattleStep | null
  // Creature ids of the last arena team
  lastTeam: string[] | null
  // How it last went down to a Sleeper
  lastDive: StartSleeperBody | null
  lastTrial: Trial | null
  mate: MateHabit
}

const initialState: BattleState = { opening: null, lastTeam: null, lastDive: null, lastTrial: null, mate: { stance: 'balanced', keeps: false, offFor: null } }

export const battleSlice = createSlice({
  name: 'battle',
  initialState,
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
    mateTold: (state, action: PayloadAction<Partial<MateHabit>>) => {
      Object.assign(state.mate, action.payload)
    },
  },
  extraReducers: (builder) => {
    builder.addCase(signedOut, () => initialState).addMatcher(api.endpoints.startTrial.matchFulfilled, (state, { meta }) => {
      state.lastTrial = meta.arg.originalArgs
    })
  },
})

export const { battleStarted, openingConsumed, teamSent, diveSent, mateTold } = battleSlice.actions
