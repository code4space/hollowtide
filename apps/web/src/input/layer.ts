import { createContext, useContext, type RefObject } from 'react'
import { topDialog } from './reach'

// The dialog a component lives in, null on the page itself
export const Layer = createContext<RefObject<HTMLElement | null> | null>(null)
export const useLayer = () => useContext(Layer)

export const isOnTop = (layer: RefObject<HTMLElement | null> | null) => (layer?.current ?? null) === topDialog()
