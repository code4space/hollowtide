import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { api } from '../api/endpoints'
import { sessionSlice } from '../api/session'
import { battleSlice } from '../features/battle/battleSlice'
import { duelSlice } from '../features/duel/duelSlice'
import { hearLocks } from '../features/guide/hearLocks'
import { practiceSlice } from '../features/practice/practiceSlice'
import { settingsSlice } from '../features/settings/settingsSlice'

const reducer = combineReducers({
  [api.reducerPath]: api.reducer,
  session: sessionSlice.reducer,
  settings: settingsSlice.reducer,
  battle: battleSlice.reducer,
  duel: duelSlice.reducer,
  practice: practiceSlice.reducer,
})

export function createStore() {
  return configureStore({
    reducer,
    middleware: (defaults) => defaults().concat(api.middleware, hearLocks),
  })
}

export type AppStore = ReturnType<typeof createStore>
export type AppDispatch = AppStore['dispatch']
export type RootState = ReturnType<typeof reducer>

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
