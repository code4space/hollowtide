// Plays one move for shoot.ts, by the rules of the server
import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import type { BattleEvent, CommandId, Rehearsal, SummonId, SummonView } from '@hollowtide/contracts'
import { COMMANDS } from '../../../api/src/content/captain.ts'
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
const ending = (winner: 0 | 1) => (rehearsal: Rehearsal): Rehearsal => {
  const battle = { ...rehearsal.battle, units: rehearsal.battle.units.map((one) => (one.side === winner ? one : { ...one, hp: 0 })) }
  return { battle, after: { ...battle, version: 2, winner }, events: [{ t: 'end', winner }] }
}

const [order, helper, end] = [query.get('order'), query.get('helper'), query.get('end')]
const played = rehearse(speciesNamed(query.get('name') ?? 'Whaleton'), { side, skillId: query.get('skill') ?? undefined })
const rehearsal = [
  ...(boss ? [withBoss] : []), ...(query.has('fall') ? [falling] : []), ...(order ? [ordering(order as CommandId)] : []),
  ...(helper ? [helping(helper as SummonId)] : []), ...(end ? [ending(end === 'won' ? 0 : 1)] : []),
].reduce((one, change) => change(one), played)

createRoot(document.getElementById('root')!).render(<Provider store={createStore()}><Theatre rehearsal={rehearsal} /></Provider>)
