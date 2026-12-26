import type { UnitView } from '@hollowtide/contracts'

const LOW = 0.25
export const isLow = ({ hp, maxHp }: Pick<UnitView, 'hp' | 'maxHp'>) => hp > 0 && hp <= maxHp * LOW
