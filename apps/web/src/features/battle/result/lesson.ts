import type { BattleView, Element, UnitView } from '@hollowtide/contracts'

export interface Lesson { text: string; elements: Element[] }

const HEAVY_SHARE = 0.5

const capital = (word: string) => word[0]!.toUpperCase() + word.slice(1)
const listed = (elements: Element[]) => elements.map(capital).join(' and ')
const reachOf = ({ elements, skills }: UnitView) => new Set([...elements, ...skills.flatMap(({ element }) => element ?? [])])

function onWarden({ boss, units }: BattleView): Lesson | null {
  const lead = units.find((unit) => unit.boss && unit.hp > 0)
  return boss && lead ? { text: `Break ${lead.name}'s Guard while its countdown runs. That stops the big move.`, elements: lead.weakTo } : null
}

function onMissingElement(team: UnitView[], foes: UnitView[]): Lesson | null {
  const reach = new Set(team.flatMap((unit) => [...reachOf(unit)]))
  const foe = foes.find(({ weakTo }) => weakTo.length > 0 && !weakTo.some((element) => reach.has(element)))
  return foe ? { text: `${foe.name} is weak to ${listed(foe.weakTo)}. Nobody in your team could use that.`, elements: foe.weakTo } : null
}

function onBurden(team: UnitView[], { rewards }: BattleView): Lesson | null {
  if (team.length < 2 || !rewards?.summary.length || team.some(({ role }) => role === 'Tanker')) return null
  const own = rewards.summary.slice(0, team.length)
  const total = own.reduce((sum, { taken }) => sum + taken, 0)
  const most = own.reduce((top, one) => (one.taken > top.taken ? one : top))
  const share = total ? most.taken / total : 0
  return share > HEAVY_SHARE ? { text: `${most.name} took ${Math.round(share * 100)}% of the damage. A Tanker can draw blows away from the others.`, elements: [] } : null
}

function onCare(team: UnitView[], { rewards }: BattleView): Lesson | null {
  const own = rewards?.summary.slice(0, team.length) ?? []
  const uncared = own.length > 0 && own.every(({ healed, shielded }) => healed + shielded === 0)
  return uncared ? { text: 'Nobody healed or shielded this time. A Support buys the others more turns.', elements: [] } : null
}

function onWeakness(team: UnitView[], foes: UnitView[]): Lesson | null {
  for (const foe of foes) {
    const expert = team.find((unit) => foe.weakTo.some((element) => reachOf(unit).has(element)))
    if (expert) {
      const elements = foe.weakTo.filter((element) => reachOf(expert).has(element))
      return { text: `${foe.name} is weak to ${listed(elements)}, and ${expert.name} can use it.`, elements }
    }
  }
  return null
}

// One plain fact to try next time
export function lessonOf(battle: BattleView): Lesson | null {
  if (battle.winner !== 1) return null
  const team = battle.units.filter(({ side }) => side === 0)
  const standing = battle.units.filter(({ side, hp }) => side === 1 && hp > 0)
  return onWarden(battle) ?? onMissingElement(team, standing) ?? onBurden(team, battle) ?? onCare(team, battle) ?? onWeakness(team, standing)
}
