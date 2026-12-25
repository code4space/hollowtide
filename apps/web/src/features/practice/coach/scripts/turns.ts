import type { BattleView, UnitView } from '@hollowtide/contracts'
import { actionName, actionOf, best, foesIn, hitsBy, missed, nameIn, only, pointAt, readyRow, sumOf, unitIn } from '../read'
import type { Judged, Reply, Script } from '../types'

const threatTo = (battle: BattleView, me: UnitView) => foesIn(battle).find(({ intent }) => intent?.targetId === me.id)
const defenderIn = ({ since }: Pick<Judged, 'since'>) => only(since, 'move').findLast(({ id }) => id === 'defend')?.unit

function blowOn(id: string, { since, after }: Judged): Reply | null {
  const from = since.findLastIndex((event) => event.t === 'move' && event.id === 'defend')
  const later = since.slice(from)
  const blow = only(later, 'damage').find((hit) => hit.unit === id && hit.source === 'hit')
  if (blow) {
    const text = blow.absorbed >= blow.amount
      ? `The blow was ${blow.amount}. The barrier took all of it. ${nameIn(after, id)} has not even noticed.`
      : `The blow was ${blow.amount}, and the barrier took ${blow.absorbed} of it. That is what Guard is for.`
    return { done: true, title: 'Worth the wait', text, at: { on: 'unit', unit: id } }
  }
  if (!later.some(({ t }) => t === 'round')) return null
  return { done: true, title: 'It never came', text: 'Happens. You still have the barrier, one shield back, and a little Momentum.', at: { on: 'unit', unit: id } }
}

export const turns: Script = {
  hello: { title: 'Slack water', text: 'Nothing is lost here and nobody gets hurt. So try things. I will talk, you play.' },
  steps: [
    {
      id: 'strike',
      task: ({ battle, me }) => {
        const [foe] = foesIn(battle)
        return foe ? { title: `${me.name} is up`, text: `Choose Attack, then ${foe.name}.`, at: { on: 'card', card: 'attack', target: foe.id } } : null
      },
      judge: (act) => {
        const hits = hitsBy(act.own, act.me.id)
        if (act.action.type !== 'attack' && !hits.length) return { title: 'That works too', text: 'Attack is the plain card. Always ready, never tired. Give it a try.', at: { on: 'card', card: 'attack' } }
        if (missed(act)) return { done: true, title: 'Slipped away', text: 'Even that was a turn. Everybody gets one, and the rope shows who is next.', at: { on: 'order' } }
        return { done: true, title: `${sumOf(hits)} damage`, text: 'One Familiar, one move. Then it is somebody else. The rope shows who is next.', at: { on: 'order' } }
      },
    },
    {
      id: 'sign',
      task: ({ battle, me }) => {
        const foe = threatTo(battle, me)
        return foe ? { title: 'It tells you first', text: `That sign is what ${foe.name} does next: ${foe.intent!.label}. The small face is who gets it.`, at: { on: 'intent', unit: foe.id } } : null
      },
    },
    {
      id: 'guard',
      task: ({ battle, me, since }) => {
        const guarded = defenderIn({ since })
        if (guarded) return { title: 'And now we wait', text: `Do what you like with ${me.name}. Then watch the blow land.` }
        const foe = threatTo(battle, me)
        return foe ? { title: 'Brace for it', text: `${foe.name} means ${me.name}. Choose Guard before it comes.`, at: { on: 'card', card: 'guard' } } : null
      },
      judge: (act) => {
        const guarded = defenderIn(act)
        if (guarded) return blowOn(guarded, act)
        const blow = only(act.events, 'damage').find(({ unit, source, by }) => unit === act.me.id && source === 'hit' && unitIn(act.after, by)?.side === 1)
        return blow ? { title: 'Ouch', text: `${blow.amount}, straight in the face. With Guard, a barrier would have met it first.`, at: { on: 'card', card: 'guard' } } : null
      },
    },
    {
      id: 'ability',
      task: ({ battle, me }) => {
        const row = best(battle.forecast.filter((one) => one.action !== 'attack' && readyRow(me)(one)))
        return row ? { title: 'Now something bigger', text: `The cards in the middle are abilities. Try ${actionName(me, row.action)}.`, at: pointAt(me, row) } : null
      },
      judge: (act) => {
        if (act.action.type !== 'skill') return { title: 'Sensible', text: 'But the cards in the middle hit harder, or help more. They do not bite you.' }
        const [dealt, name] = [sumOf(hitsBy(act.own, act.me.id)), actionName(act.me, actionOf(act))]
        const plain = act.before.forecast.find(({ action, target }) => action === 'attack' && act.action.type === 'skill' && target === act.action.target)
        if (dealt && plain) return { done: true, title: name, text: `${dealt}. Attack would have done about ${plain.damage}. The price: now it has to rest.` }
        return { done: true, title: name, text: 'Not every ability is for hitting. Its card says what it does. Now it has to rest.' }
      },
    },
    {
      id: 'rest',
      task: ({ me }) => {
        const tired = me.skills.find(({ cooldownLeft }) => cooldownLeft > 0)
        return tired ? { title: 'Out of breath', text: `The clock on ${tired.name} counts its turns. Use abilities when it matters, not because they are there.`, at: { on: 'card', card: tired.slot } } : null
      },
    },
  ],
  meanwhile: ({ me }) => ({ title: 'Your move', text: `Nothing threatens ${me.name} just now. Hit something, and watch the sign over there.` }),
  bye: { title: 'That is a turn', text: 'All of it, really. Now win this one, and it counts.' },
}
