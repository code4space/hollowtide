import { configureStore } from '@reduxjs/toolkit'
import { officeApi } from './officeApi'

// Apart from the store of the game, an administrator is no player
export const createOfficeStore = () => configureStore({ reducer: { [officeApi.reducerPath]: officeApi.reducer }, middleware: (defaults) => defaults().concat(officeApi.middleware) })
