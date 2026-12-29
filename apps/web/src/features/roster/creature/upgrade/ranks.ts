import type { RankUpView, RungView } from '@hollowtide/contracts'
import { factIcon, rungIcon } from '../../../../lib/art'
import { listed } from '../../dossier/shiftArt'

export type Shape = 'coin' | 'gem' | 'crown'
// Where something opens the pip has a shape of its own
export const shapeOf = (rank: number, rungs: readonly Pick<RungView, 'rank'>[]): Shape => {
  const at = rungs.findIndex((rung) => rung.rank === rank)
  return at < 0 ? 'coin' : at === rungs.length - 1 && rungs.length > 1 ? 'crown' : 'gem'
}
export const iconOfRank = (rank: number, rungs: readonly RungView[]) => rungIcon(shapeOf(rank, rungs) === 'crown' ? 'mastery' : 'touch')
export const rowsOf = ({ grows }: Pick<RankUpView, 'grows'>) => grows.map(({ icon, ...row }) => ({ ...row, icon: factIcon(icon) }))

export function spokenRank(rank: number, max: number, rungs: readonly RungView[]) {
  const ahead = rungs.filter(({ rank: at }) => at > rank).map(({ rank: at, name }) => `rank ${at} opens ${name}`)
  return `Rank ${rank} of ${max}${ahead.length ? `, ${listed(ahead)}` : ''}`
}
