import type { BattleView, UnitView } from '@hollowtide/contracts'
import { actionName, best, commandIn, foesIn, hitsBy, nameIn, only, pointAt, readyRow, shareIn, sumOf, unitIn } from '../read'
import type { Judged, Reply, Script } from '../types'

const DANGER = { low: 0, medium: 1, high: 2 }
const COST = 2

const worstPlan = (battle: BattleView) => foesIn(battle)
  .filter(({ intent }) => intent && unitIn(battle, intent.targetId)?.side === 0)
  .sort((a, b) => DANGER[b.intent!.danger] - DANGER[a.intent!.danger])[0]
const isFree = (battle: BattleView, id: string) => commandIn(battle, id)?.blocked === null
const wasGiven = ({ since }: Pick<Judged, 'since'>, id: string) => only(since, 'command').some((command) => command.side === 0 && command.id === id)
const isBraced = ({ conditions }: UnitView) => conditions.some(({ id }) => id === 'braced')

function held({ events, before, after }: Judged): Reply | null {
  const hit = only(events, 'damage').find(({ unit, by, source }) => source === 'hit' && unitIn(after, by)?.side === 1 && before.units.some((one) => one.id === unit && one.side === 0 && isBraced(one)))
  const brace = commandIn(after, 'brace')
  if (!hit || !brace) return null
  return { title: 'The Line held', text: `${hit.amount} for ${nameIn(after, hit.unit)}, instead of about ${Math.round(hit.amount / (1 - shareIn(brace.description)))}. That was your voice.`, at: { on: 'unit', unit: hit.unit } }
}

export const captain: Script = {
  hello: { title: 'Now it is about you', text: 'You stand behind them, and they listen. A word from you is not a turn. It costs Resolve.' },
  steps: [
    {
      id: 'read',
      task: ({ battle }) => {
        const foe = worstPlan(battle)
        return foe ? { title: 'Read this first', text: `${foe.name} is about to use ${foe.intent!.label} on ${nameIn(battle, foe.intent!.targetId)}. You know it, and you may answer it.`, at: { on: 'intent', unit: foe.id } } : null
      },
    },
    {
      id: 'brace',
      task: ({ battle }) => (isFree(battle, 'brace') ? { title: 'Hold the Line', text: `Say it now. It costs ${COST} Resolve, and nobody loses a turn.`, at: { on: 'command', command: 'brace' } } : null),
      judge: ({ action, after, me }) => {
        if (action.type !== 'command') return { title: 'You said nothing', text: 'Also a way. But your words stand ready on the captain\'s bar, beside the cards.', at: { on: 'captain' } }
        if (action.commandId !== 'brace') return { title: 'They heard you', text: 'A good word, for another moment. For a blow that is coming, it is Hold the Line.' }
        const share = shareIn(commandIn(after, 'brace')?.description ?? '')
        return { done: true, title: 'They dig in', text: `${share ? `${Math.round(share * 100)}% less damage for everybody` : 'Less damage for everybody'}. And it is still ${me.name}'s turn: choose a card.`, at: { on: 'card', card: 'attack' } }
      },
    },
    {
      id: 'resolve',
      task: ({ battle: { captain: bar, round }, done }) => {
        const resting = bar?.commands.find(({ restLeft }) => restLeft > 0)
        if (!bar || !resting || round < 2 || !done.includes('brace')) return null
        return { title: `${bar.resolve} Resolve`, text: `One comes back every round, up to ${bar.most}. ${resting.name} has to rest as well: ${resting.restLeft} more ${resting.restLeft === 1 ? 'round' : 'rounds'}.`, at: { on: 'captain' } }
      },
    },
    {
      id: 'press',
      task: ({ battle, me, since }) => {
        const row = best(battle.forecast.filter(readyRow(me)))
        if (wasGiven({ since }, 'press')) return row ? { title: 'Now!', text: `They are listening. ${me.name} hits harder for this one turn: ${actionName(me, row.action)}.`, at: pointAt(me, row) } : null
        return isFree(battle, 'press') && row ? { title: 'Press the Attack', text: 'Now the other way round. First the word, then the blow, in that order.', at: { on: 'command', command: 'press' } } : null
      },
      judge: (act) => {
        if (act.action.type === 'command') return null
        const dealt = sumOf(hitsBy(act.own, act.me.id))
        if (!wasGiven(act, 'press')) return dealt ? { title: `${dealt}, unasked`, text: 'It would have been more with a word from you. Press the Attack, before the blow.', at: { on: 'command', command: 'press' } } : null
        const share = shareIn(commandIn(act.after, 'press')?.description ?? '')
        if (!dealt) return { title: 'Still ready', text: 'The word holds for one turn each. Let somebody hit before it fades.' }
        return { done: true, title: `${dealt} damage`, text: `Without you it would have been about ${Math.round(dealt / (1 + share))}. The others have it for one turn each, too.`, at: { on: 'captain' } }
      },
    },
  ],
  remarks: [{ id: 'held', hear: held }],
  meanwhile: ({ battle: { captain: bar } }) => (bar && bar.resolve < COST
    ? { title: 'Save your breath', text: `${bar.resolve} Resolve is not enough for a word. Fight on, it comes back by itself.` }
    : { title: 'Fight on', text: 'Your words are resting. Theirs is the next move, and yours the one after.' }),
  bye: { title: 'Aye, Captain', text: 'Read, answer, press on. There is nothing more to it. Finish them.' },
}
