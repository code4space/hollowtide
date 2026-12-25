import { createSlice } from '@reduxjs/toolkit'
import type { DuelStep, DuelView } from '@hollowtide/contracts'
import type { LineStatus } from '../../api/live'
import { signedOut } from '../../api/session'

interface DuelState {
  line: LineStatus
  view: DuelView | null
  // Durations in the view count from here
  heardAt: number
  missed: DuelStep['missed']
  // Steps still waiting for their animation
  steps: DuelStep[]
}

const initialState: DuelState = { line: 'connecting', view: null, heardAt: 0, missed: null, steps: [] }

export const duelSlice = createSlice({
  name: 'duel',
  initialState,
  reducers: {
    lineChanged: (state, { payload }: { payload: LineStatus }) => {
      state.line = payload
    },
    duelLoaded: (state, { payload: { view, askedAt, heardAt } }: { payload: { view: DuelView | null; askedAt: number; heardAt: number } }) => {
      // Something newer arrived in the meantime
      if (state.heardAt > askedAt) return
      Object.assign(state, { view, heardAt, missed: null, steps: [] })
    },
    duelHeard: {
      prepare: (step: DuelStep) => ({ payload: { step, at: Date.now() } }),
      reducer: (state, { payload: { step, at } }: { payload: { step: DuelStep; at: number } }) => {
        const { battle, id } = step.duel
        const known = state.view?.id === id ? state.view.battle.version : -1
        if (battle.version < known) return
        if (battle.version > known) {
          if (step.opening) state.steps = []
          state.steps.push(step)
          state.missed = step.missed
        }
        state.view = step.duel
        state.heardAt = at
      },
    },
    stepsShown: (state) => {
      state.steps = []
    },
  },
  extraReducers: (build) => build.addCase(signedOut, () => initialState),
})

export const { lineChanged, duelLoaded, duelHeard, stepsShown } = duelSlice.actions

export const isRunning = (view: DuelView | null): view is DuelView => view !== null && view.result === null
