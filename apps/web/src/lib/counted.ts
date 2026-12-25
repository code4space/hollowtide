import type { PlayerView } from '@hollowtide/contracts'

export const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`
export const recordWords = ({ wins, losses }: PlayerView['record']) => `${counted(wins, 'win')}, ${counted(losses, 'loss', 'losses')}`
