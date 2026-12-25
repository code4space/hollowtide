import type { CSSProperties } from 'react'
import sizes from './sizes.json'

// Pictures of public/chart, built by art/chart
export type DrawnName = keyof typeof sizes
export const isDrawn = (name: string): name is DrawnName => Object.hasOwn(sizes, name)
export const sizeOf = (name: DrawnName): [number, number] => sizes[name] as [number, number]
export const drawnFile = (name: string) => `/chart/${name}.png`
export const at = (x: number, y: number) => ({ '--x': Math.round(x), '--y': Math.round(y) }) as CSSProperties
