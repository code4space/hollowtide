import type { BattleRewards, BattleView, UnitSummary, UnitView } from '@hollowtide/contracts'
import { sleeperOutcome } from '../boss/end/outcome'
import { titlesOf } from './titles'

type Growth = BattleRewards['creatures'][number]

export interface Victor {
  unit: UnitView
  title: string | null
  feats: UnitSummary | null
  growth: Growth | null
  exiled: boolean
}

// Summary lists all units, growth only the team
export function victorsOf({ units, rewards }: BattleView): Victor[] {
  const team = units.flatMap((unit, index) => (unit.side === 0 ? [{ unit, feats: rewards?.summary[index] ?? null }] : []))
  const known = team.flatMap(({ feats }) => (feats ? [feats] : []))
  const titles = titlesOf(known)
  const growths = [...(rewards?.creatures ?? [])]
  let lost = rewards?.exiled ?? null

  return team.map(({ unit, feats }) => {
    const at = growths.findIndex(({ name }) => name === unit.name)
    const growth = at < 0 ? null : growths.splice(at, 1)[0]!
    const exiled = !growth && lost?.name === unit.name
    if (exiled) lost = null
    return { unit, feats, growth, exiled, title: feats ? titles[known.indexOf(feats)]! : null }
  })
}

export function outcomeOf(battle: BattleView) {
  const { units, round, winner, boss } = battle
  if (boss?.sleeper) return sleeperOutcome(battle)
  const foes = units.filter(({ side }) => side === 1)
  const felled = foes.filter(({ hp }) => hp <= 0).length
  const rounds = `${round} ${round === 1 ? 'round' : 'rounds'}`
  const warden = foes.find(({ boss }) => boss)
  if (winner === 0) return warden ? `${warden.name} beaten in ${rounds}` : `Won in ${rounds}`
  return `${felled} of ${foes.length} foes felled in ${rounds}`
}
