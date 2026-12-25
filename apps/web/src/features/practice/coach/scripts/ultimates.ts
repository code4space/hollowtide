import type { BattleEvent, BattleView } from '@hollowtide/contracts'
import { best, only, sumOf, unitIn } from '../read'
import type { Reply, Script } from '../types'

const FULL = 100
const isFull = ({ momentum }: BattleView) => momentum[0] >= FULL

function whatItDid(own: BattleEvent[], after: BattleView): string {
  const dealt = sumOf(only(own, 'damage').filter(({ unit }) => unitIn(after, unit)?.side === 1))
  const healed = only(own, 'heal').filter(({ unit }) => unitIn(after, unit)?.side === 0).reduce((sum, { amount }) => sum + amount, 0)
  const asleep = only(own, 'status').filter(({ kind }) => kind === 'sleep').length
  const parts = [dealt > 0 && `${dealt} damage`, healed > 0 && `${healed} health back`, asleep > 0 && `${asleep === 1 ? 'one foe' : `${asleep} foes`} asleep`].filter(Boolean)
  return parts.length ? parts.join(', ') : 'That was something'
}

export const ultimates: Script = {
  hello: { title: 'The big moment', text: 'Each of them has one thing it only does when the time is right. We are close.' },
  steps: [
    {
      id: 'fill',
      task: ({ battle: { momentum }, since }) => ({
        title: `${momentum[0]} of ${FULL}`, at: { on: 'momentum' },
        text: since.length ? 'Getting there. A soft spot is the quickest way, and Guard counts a little, too.' : 'That is Momentum, for the whole team. Every blow fills it, weak hits most of all.',
      }),
      judge: ({ after }) => (isFull(after) ? { done: true, title: 'Full to the brim', text: 'It belongs to all three, but only one may have it. Then it is empty again.', at: { on: 'momentum' } } : null),
    },
    {
      id: 'compare',
      task: ({ battle }) => (isFull(battle) ? { title: 'Who gets it?', text: 'Look at all three before you choose. The best one is the one you need now.', at: { on: 'momentum' }, compare: true } : null),
    },
    {
      id: 'letgo',
      task: ({ battle, me }) => {
        if (!isFull(battle) || !me.ultimate) return null
        const target = best(battle.forecast.filter(({ action }) => action === 'ultimate'))?.target
        return { title: me.ultimate.name, text: `That is what ${me.name} would do. Take it, or play on and wait for somebody else's turn.`, at: { on: 'card', card: 'ultimate', target } }
      },
      judge: ({ action, own, after, me }): Reply | null =>
        (action.type === 'ultimate' ? { done: true, title: me.ultimate?.name ?? 'There it goes', text: `${whatItDid(own, after)}. The wave is empty, and fills again from the next blow.`, at: { on: 'momentum' } } : null),
    },
  ],
  meanwhile: () => null,
  bye: { title: 'Do not save it for ever', text: 'A full wave you never used is only water. Now finish them.' },
}
