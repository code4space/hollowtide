// Plays one move for shoot.ts, by the rules of the server
import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import type { BattleEvent, CommandId, Element, QuirkDeed, QuirkId, Rehearsal, SummonId, SummonView } from '@hollowtide/contracts'
import { COMMANDS } from '../../../api/src/content/captain.ts'
import { quirkKind } from '../../../api/src/content/quirks.ts'
import { speciesNamed } from '../../../api/src/content/species.ts'
import { SUMMONS } from '../../../api/src/content/summons.ts'
import { rehearse } from '../../../api/src/modules/practice/rehearsal.ts'
import '../../src/styles/tokens.css'
import '../../src/styles/base.css'
import '../../src/styles/ui.css'
import { createStore } from '../../src/app/store'
import { Theatre } from '../../src/features/battle/theatre/Theatre'

const query = new URLSearchParams(location.search)
const side = query.get('side') === '1' ? 1 : 0
const boss = query.has('boss')

function withBoss(rehearsal: Rehearsal): Rehearsal {
  const lead = rehearsal.battle.units.find((unit) => unit.side === side)!.id
  const crown = (battle: Rehearsal['battle']) => ({ ...battle, units: battle.units.map((unit) => ({ ...unit, boss: unit.id === lead })) })
  return { ...rehearsal, battle: crown(rehearsal.battle), after: crown(rehearsal.after) }
}
// Somebody falls, to look at how
function falling(rehearsal: Rehearsal): Rehearsal {
  const unit = rehearsal.battle.units.find((one) => one.side === side)!.id
  const events: BattleEvent[] = [{ t: 'faint', unit }]
  const units = rehearsal.battle.units.map((one) => (one.id === unit ? { ...one, hp: 0 } : one))
  return { ...rehearsal, events, after: { ...rehearsal.battle, version: 2, units } }
}

// The captain gives the word
const ordering = (id: CommandId) => (rehearsal: Rehearsal): Rehearsal => {
  const { units } = rehearsal.battle
  const mine = units.filter((one) => one.side === side)
  const wanted = COMMANDS[id].target
  const down = wanted === 'fallen' ? mine[1]!.id : ''
  const battle = { ...rehearsal.battle, units: units.map((one) => (one.id === down ? { ...one, hp: 0 } : one)) }
  const target = wanted === 'enemy' ? units.find((one) => one.side !== side)!.id : down || (wanted === 'ally' ? mine[1]!.id : null)
  return { battle, after: { ...battle, version: 2 }, events: [{ t: 'command', side, id, name: COMMANDS[id].name, unit: mine[0]!.id, target }] }
}
// Somebody is called for help, and strikes
const helping = (kind: SummonId) => (rehearsal: Rehearsal): Rehearsal => {
  const { units } = rehearsal.battle
  const summon: SummonView = { id: 's1', kind, name: SUMMONS[kind].name, description: SUMMONS[kind].description, side, owner: units.find((one) => one.side === side)!.id, rounds: 2 }
  const foes = units.filter((one) => one.side !== side)
  const events: BattleEvent[] = [
    { t: 'summon', how: 'comes', summon }, { t: 'summon', how: 'acts', summon },
    ...foes.map((foe): BattleEvent => ({ t: 'damage', unit: foe.id, amount: 60, absorbed: 0, crit: false, effect: 'normal', source: 'summon', hp: foe.hp - 60, barrier: 0 })),
    { t: 'summon', how: 'leaves', summon },
  ]
  return { battle: rehearsal.battle, after: { ...rehearsal.battle, version: 2 }, events }
}
// One blow of every weight: solid, heavy and critical, stopped, and one that breaks
const striking = (element: Element) => (rehearsal: Rehearsal): Rehearsal => {
  const { units } = rehearsal.battle
  const [by, foe] = [units.find((one) => one.side === side)!, units.find((one) => one.side !== side)!]
  const battle = { ...rehearsal.battle, units: units.map((one) => (one.id === foe.id ? { ...one, hp: one.maxHp, guard: 2, maxGuard: 3 } : one)) }
  const move: BattleEvent = { t: 'move', unit: by.id, id: 'attack', name: 'Attack', target: foe.id, style: 'melee', element }
  const hit = (share: number, left: number, more: Partial<Extract<BattleEvent, { t: 'damage' }>> = {}): BattleEvent =>
    ({ t: 'damage', unit: foe.id, amount: Math.round(foe.maxHp * share), absorbed: 0, crit: false, effect: 'normal', source: 'hit', hp: Math.round(foe.maxHp * left), barrier: 0, ...more })
  const events: BattleEvent[] = [
    move, hit(0.12, 0.88), { t: 'turn', unit: by.id }, move, hit(0.3, 0.58, { crit: true, effect: 'weak' }), { t: 'guard', unit: foe.id, guard: 1 }, { t: 'chain', unit: foe.id, links: 2, by: by.id },
    { t: 'turn', unit: by.id }, move, hit(0.1, 0.58, { absorbed: Math.round(foe.maxHp * 0.1), barrier: 20, effect: 'resist' }), { t: 'turn', unit: by.id },
    move, hit(0.16, 0.42, { effect: 'weak' }), { t: 'guard', unit: foe.id, guard: 0 }, { t: 'break', unit: foe.id, by: by.id },
  ]
  return { battle, after: { ...battle, version: 2 }, events }
}
// What the ultimate left for later, by the word of its kit
const coming = (rehearsal: Rehearsal): Rehearsal => {
  const move = rehearsal.events.find((event) => event.t === 'move')
  const foes = rehearsal.battle.units.filter((one) => one.side !== side)
  if (move?.t !== 'move') return rehearsal
  const events: BattleEvent[] = [
    { ...move, style: 'area', element: (query.get('later') ?? 'ember') as Element, target: null },
    ...foes.map((foe): BattleEvent => ({ t: 'damage', unit: foe.id, amount: 60, absorbed: 0, crit: false, effect: 'normal', source: 'hit', hp: foe.hp - 60, barrier: 0 })),
  ]
  return { ...rehearsal, after: { ...rehearsal.battle, version: 2 }, events }
}
// A foe does what it always does
const DEEDS: Record<QuirkId, [QuirkDeed, string]> = {
  hothead: ['grows', 'Temper rising: 70% harder'], ringleader: ['silenced', 'Nobody listens now'], bodyguard: ['steps', 'Steps in front'],
  coward: ['runs', 'Runs behind the others'], hoarder: ['spills', '30 Momentum spilled'], copycat: ['copies', 'Repeats Riptide Coil'],
}
const habitual = (id: QuirkId) => (rehearsal: Rehearsal): Rehearsal => {
  const [foe, other] = rehearsal.battle.units.filter((one) => one.side === 1)
  const [deed, text] = DEEDS[id]
  const quirk = { ...quirkKind(id), awake: true, now: text, gauge: id === 'hothead' ? { value: 2, max: 3 } : id === 'hoarder' ? { value: 30, max: 45 } : null }
  const battle = { ...rehearsal.battle, units: rehearsal.battle.units.map((one) => (one.id === foe!.id ? { ...one, quirk } : one)) }
  return { battle, after: { ...battle, version: 2 }, events: [{ t: 'quirk', unit: foe!.id, deed, text, quirk, other: other?.id }] }
}
const ending = (winner: 0 | 1) => (rehearsal: Rehearsal): Rehearsal => {
  const battle = { ...rehearsal.battle, units: rehearsal.battle.units.map((one) => (one.side === winner ? one : { ...one, hp: 0 })) }
  return { battle, after: { ...battle, version: 2, winner }, events: [{ t: 'end', winner }] }
}

const [order, helper, end, blow, habit] = ['order', 'helper', 'end', 'blow', 'habit'].map((name) => query.get(name))
const played = rehearse(speciesNamed(query.get('name') ?? 'Whaleton'), { side, skillId: query.get('skill') ?? undefined })
const rehearsal = [
  ...(boss ? [withBoss] : []), ...(query.has('fall') ? [falling] : []), ...(order ? [ordering(order as CommandId)] : []),
  ...(query.has('later') ? [coming] : []), ...(helper ? [helping(helper as SummonId)] : []), ...(blow ? [striking(blow as Element)] : []), ...(habit ? [habitual(habit as QuirkId)] : []), ...(end ? [ending(end === 'won' ? 0 : 1)] : []),
].reduce((one, change) => change(one), played)

createRoot(document.getElementById('root')!).render(<Provider store={createStore()}><Theatre rehearsal={rehearsal} /></Provider>)
