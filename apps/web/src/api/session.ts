import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type SessionStatus = 'checking' | 'signedIn' | 'signedOut' | 'unreachable'

interface SessionState {
  status: SessionStatus
  accessToken: string | null
  // Why somebody is out who did not ask for it
  notice: string | null
  // Shown once, kept nowhere else
  newCodes: string[] | null
}

const initialState: SessionState = { status: 'checking', accessToken: null, notice: null, newCodes: null }

export const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    signedIn: (state, action: PayloadAction<string>): SessionState => ({
      ...initialState,
      status: 'signedIn',
      accessToken: action.payload,
      newCodes: state.newCodes,
    }),
    signedOut: (_state, action: PayloadAction<string | undefined>): SessionState => ({ ...initialState, status: 'signedOut', notice: action.payload ?? null }),
    checking: (): SessionState => initialState,
    unreachable: (): SessionState => ({ ...initialState, status: 'unreachable' }),
    codesIssued: (state, action: PayloadAction<string[]>): SessionState => ({ ...state, newCodes: action.payload }),
    codesPutAway: (state): SessionState => ({ ...state, newCodes: null }),
  },
})

export const { signedIn, signedOut, checking, unreachable, codesIssued, codesPutAway } = sessionSlice.actions
