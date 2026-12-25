import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type SessionStatus = 'checking' | 'signedIn' | 'signedOut' | 'unreachable'

interface SessionState {
  status: SessionStatus
  accessToken: string | null
}

const initialState: SessionState = { status: 'checking', accessToken: null }

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    signedIn: (_state, action: PayloadAction<string>): SessionState => ({
      status: 'signedIn',
      accessToken: action.payload,
    }),
    signedOut: (): SessionState => ({ status: 'signedOut', accessToken: null }),
    checking: (): SessionState => initialState,
    unreachable: (): SessionState => ({ status: 'unreachable', accessToken: null }),
  },
})

export const { signedIn, signedOut, checking, unreachable } = sessionSlice.actions
