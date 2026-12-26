import type { BattleView, BossMark } from '@hollowtide/contracts'

const marksOf = ({ boss }: Pick<BattleView, 'boss'>): BossMark[] => boss?.sleeper?.marks ?? []

export const marksOn = (battle: BattleView, unit: string) => marksOf(battle).filter((mark) => mark.unit === unit)
export const markAt = (battle: BattleView, place: number) => marksOf(battle).find((mark) => mark.place === place)
// Those that belong to nobody else are its own
export const ownMarks = (battle: BattleView, lead: string) => marksOf(battle).filter(({ unit, place }) => place === undefined && (!unit || unit === lead))
