import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { BattleView, PracticeId } from '@hollowtide/contracts'
import { api } from '../../api/endpoints'
import { begin, follow, goOn, type CoachState } from './coach/coach'
import { scriptOf } from './coach/scripts'

interface PracticeState {
  // The lesson as the coach last saw it
  battle: BattleView | null
  coach: CoachState | null
  // Where the player was before the lesson
  before: { lesson: PracticeId; to: string } | null
}
export type Kept = Pick<CoachState, 'done' | 'heard' | 'bidden' | 'quiet'>

const initialState: PracticeState = { battle: null, coach: null, before: null }

function open(state: PracticeState, battle: BattleView, kept?: Kept) {
  const script = scriptOf(battle.lesson)
  Object.assign(state, { battle, coach: script && begin(script, battle, kept) })
}

export const practiceSlice = createSlice({
  name: 'practice',
  initialState,
  reducers: {
    // After a reload, or on another device
    coachCalled: (state, { payload: { battle, kept } }: PayloadAction<{ battle: BattleView; kept?: Kept }>) => open(state, battle, kept),
    practiseFirst: (state, { payload }: PayloadAction<PracticeState['before']>) => { state.before = payload },
    wentOn: (state) => {
      const script = scriptOf(state.battle?.lesson)
      if (script && state.battle && state.coach) state.coach = goOn(script, state.coach, state.battle)
    },
    coachSilenced: (state) => {
      if (state.coach) state.coach.quiet = true
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(api.endpoints.startPractice.matchFulfilled, (state, { payload }) => open(state, payload.battle))
      .addMatcher(api.endpoints.battleAction.matchFulfilled, (state, { payload, meta }) => {
        const { battleId, version, action } = meta.arg.originalArgs
        const { battle: before, coach } = state
        const script = scriptOf(before?.lesson)
        if (!script || !before || !coach || before.id !== battleId) return
        if (before.version === version) state.coach = follow(script, coach, { before, after: payload.battle, action, events: payload.events })
        state.battle = payload.battle
      })
  },
})

export const { coachCalled, practiseFirst, wentOn, coachSilenced } = practiceSlice.actions
