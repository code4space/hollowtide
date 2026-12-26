import type { BattleView, FactView, ForecastView, SetUpView, UnitView } from '@hollowtide/contracts'
import { chainHint } from '../chainHint'
import { fallenOf } from '../commands'
import { threatTo } from '../stage/intentTargets'
import { AIM_NAMES, shelterOf, type Aim, type Card } from './cards'
import type { DeckState } from './deckState'

interface Words { title: string; text: string }
export interface Line extends Words {
  aim?: string
  // For where the words find no room
  short?: Words
  facts: FactView[]
}

const reasonOf = ({ state, wait, name, call }: Card) => {
  if (call) return call.reason && `${call.reason}.`
  if (state === 'cooling') return `${name} is ready in ${wait} ${wait === 1 ? 'turn' : 'turns'}.`
  if (state === 'muffled') return 'Muffled: abilities are out of reach.'
  if (state === 'charging') return 'It needs 100 Momentum.'
  return null
}

const conditionText = ({ hp, maxHp }: UnitView) => (hp > 0 ? `${hp} of ${maxHp} HP` : 'Lies down, but listens')
const damageText = ({ damage }: ForecastView) => `about ${damage} damage`

function hitText(unit: UnitView, card: Card, row: ForecastView): string {
  const chain = card.id === 'attack' ? null : chainHint(unit)
  const notes = [
    row.effect === 'weak' && 'a weak spot', row.effect === 'resist' && 'it resists', row.reaction && `sets off ${row.reaction.name}`,
    chain && `chain ${chain.more}${chain.cracks ? ' and cracks Guard' : ''}`,
    unit.side === 1 && unit.effects.taunting && 'it draws every attack', row.breaks && 'breaks its Guard', row.fells && 'fells it', row.holds && 'but it cannot fall yet',
  ].filter(Boolean)
  return [damageText(row), ...notes].join(', ')
}

function aimOf(battle: BattleView, card: Card) {
  if (card.call && card.aim === 'self') return battle.units.find(({ id }) => id === battle.activeUnit)?.name
  const [first, second] = card.aim === 'fallen' ? fallenOf(battle) : []
  return first && !second ? first.name : AIM_NAMES[card.aim] || undefined
}

const ON_TARGET = /, (target|one foe)\b/
// The line has named them already
const REACH: Record<Aim, RegExp | null> = { enemy: ON_TARGET, ally: ON_TARGET, anyone: ON_TARGET, fallen: ON_TARGET, foes: /, every foe\b/, team: /, whole team\b/, self: /, self\b/, none: null }
const factsOf = ({ aim, facts }: Card): FactView[] => {
  const reach = REACH[aim]
  return reach ? facts.map(({ icon, text }) => ({ icon, text: text.replace(reach, '') })) : facts
}

// The number over the target has said that already
const isPlainHit = ({ text }: FactView) => /^\d+% damage$/.test(text)
const setUpFact = ({ percent, leaves }: SetUpView): FactView =>
  ({ icon: 'status', text: `Set Up, ${percent}% chance: ${leaves.map((cue) => (cue === 'marked' ? 'a Mark' : cue)).join(' or ')}` })
// What else the move does to whoever is aimed at
function aimedFacts({ setUp }: BattleView, card: Card, isHit: boolean): FactView[] {
  const others = factsOf(card).filter((fact) => !(isHit && isPlainHit(fact)))
  return isHit && setUp ? [...others, setUpFact(setUp)] : others
}

// What is left of the announced blows
function shelterFacts(battle: BattleView, card: Card): FactView[] {
  const spared = shelterOf(battle, card)
  if (!spared.length) return []
  const sum = (numbers: number[]) => numbers.reduce((total, one) => total + one, 0)
  const was = sum(battle.units.filter(({ id }) => spared.some((threat) => threat.id === id)).map((unit) => threatTo(battle, unit)?.damage ?? 0))
  const is = sum(spared.map(({ damage }) => damage))
  return [{ icon: 'barrier', text: `${is ? `About ${is}` : 'Nothing'} gets through, instead of ${was}` }]
}

// Commands always say it in full, for there is no other place on a phone
const explained = ({ text }: Card) => (/[.!?]$/.test(text) ? text : `${text}.`)

function aimedLine(battle: BattleView, card: Card, unit: UnitView): Line {
  const title = `${card.name}: ${unit.name}`
  if (card.call) return { title, text: `${conditionText(unit)}. ${explained(card)}`, short: { title, text: explained(card) }, facts: [] }
  const row = battle.forecast.find(({ action, target }) => action === card.action && target === unit.id)
  // The lit card says its own name
  const short = { title: unit.name, text: row ? damageText(row) : conditionText(unit) }
  return { title, text: row ? hitText(unit, card, row) : short.text, short, facts: aimedFacts(battle, card, Boolean(row)) }
}

// What the hit will do, or whom it is for, and what else comes with it
export function lineOf(battle: BattleView, card: Card, { step, target, armed }: DeckState): Line {
  const unit = step === 'target' && battle.units.find(({ id }) => id === target)
  if (unit) return aimedLine(battle, card, unit)
  const aim = aimOf(battle, card)
  const isWords = Boolean(card.call) || card.facts.length === 0
  return {
    title: card.name, aim: armed && aim ? `${aim}: press again` : aim, facts: [...(isWords ? [] : factsOf(card)), ...shelterFacts(battle, card)],
    text: [reasonOf(card), isWords && explained(card)].filter(Boolean).join(' '),
  }
}
