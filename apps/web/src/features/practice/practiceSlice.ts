import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { PracticeId } from '@hollowtide/contracts'

interface PracticeState {
  // Where the player was before the lesson
  before: { lesson: PracticeId; to: string } | null
}

export const practiceSlice = createSlice({
  name: 'practice',
  initialState: { before: null } as PracticeState,
  reducers: {
    practiseFirst: (state, { payload }: PayloadAction<PracticeState['before']>) => { state.before = payload },
  },
})

export const { practiseFirst } = practiceSlice.actions
