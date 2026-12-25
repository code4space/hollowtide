import type { BattleView, StatusKind, UnitView } from '@hollowtide/contracts'
import { capital } from '../../../../lib/elements'
import { actionName, best, foesIn, friendsIn, hitsBy, nameIn, only, pointAt, readyRow, sumOf, unitIn, type Skill } from '../read'
import type { Now, Script } from '../types'

const STATE: Record<StatusKind, string> = { burn: 'burning', chill: 'chilled', shock: 'shocked', poison: 'poisoned', sleep: 'asleep' }
const CHAIN_OF = 3

const leaves = ({ cooldownLeft, target, facts }: Skill) => cooldownLeft === 0 && target === 'enemy' && facts.some(({ icon, text }) => icon === 'status' && /burn|chill|shock|poison|sleep/.test(text))
const hits = ({ cooldownLeft, target, facts }: Skill) => cooldownLeft === 0 && target === 'enemy' && facts.some(({ icon }) => icon === 'damage')

const healthiest = (foes: UnitView[]) => [...foes].sort((a, b) => b.hp + b.barrier - a.hp - a.barrier)[0]
const reactionRow = (battle: BattleView, me: UnitView) => best(battle.forecast.filter((row) => row.reaction && readyRow(me)(row)))

// Those who still have their turn in this round
function toCome(battle: BattleView): UnitView[] {
  const from = battle.order.indexOf(battle.activeUnit ?? '')
  return friendsIn(battle).filter(({ id }) => battle.order.indexOf(id) >= from)
}
const chainable = ({ battle }: Now) => toCome(battle).filter(({ skills, broken, status }) => !broken && status?.kind !== 'sleep' && skills.some(hits))

export const together: Script = {
  hello: { title: 'Three is a crowd', text: 'And that is the idea. Today they help each other, and you say how.' },
  steps: [
    {
      id: 'chain',
      task: (now) => {
        const { battle, me } = now
        const linked = foesIn(battle).find(({ effects }) => effects.chain > 0)
        const links = linked?.effects.chain ?? 0
        const able = chainable(now)
        const wanted = Math.min(CHAIN_OF, friendsIn(battle).length)
        const skill = me.skills.find(leaves) ?? me.skills.find(hits)
        const foe = linked ?? healthiest(foesIn(battle))
        if (!foe || !skill || wanted < 2 || links + able.length < wanted) return null
        const at = { on: 'card', card: skill.slot, target: foe.id } as const
        if (!links) return { title: 'All on one', text: `One foe, one round, one ability from everybody. ${me.name} begins, on ${foe.name}.`, at }
        return { title: `${links === 1 ? 'One link' : `${links} links`}`, text: `Now ${me.name}: ${skill.name}, or any ability that hits, on ${foe.name} again.`, at }
      },
      judge: ({ own, events, action, before, after }) => {
        const wanted = Math.min(CHAIN_OF, friendsIn(before).length)
        const link = only(own, 'chain').at(-1)
        if (link && link.links >= wanted) return { done: true, title: `A chain of ${link.links}`, text: 'Each link hits 12% harder than the last. The third also takes a shield and gives Momentum.', at: { on: 'unit', unit: link.unit } }
        const fallen = only(own, 'faint').find(({ unit }) => unitIn(before, unit)?.side === 1)
        if (link && fallen) return { done: true, title: `${link.links} links`, text: `And then ${nameIn(after, fallen.unit)} fell over. Too good is also a way to end a chain.` }
        const began = foesIn(before).some(({ effects }) => effects.chain > 0)
        if (began && action.type === 'attack') return { title: 'Attack is no link', text: 'Only abilities count, each from somebody else, all in the same round.' }
        return began && events.some(({ t }) => t === 'round') ? { title: 'The round is over', text: 'And the chain with it. It only holds within one round. We try again.' } : null
      },
    },
    {
      id: 'leave',
      task: ({ battle, me }) => {
        const [skill, foe] = [me.skills.find(leaves), healthiest(foesIn(battle).filter(({ status }) => !status))]
        return skill && foe ? { title: 'Leave something behind', text: `${skill.name} sets a foe on fire. ${foe.name} looks cold.`, at: { on: 'card', card: skill.slot, target: foe.id } } : null
      },
      judge: ({ own, me, after }) => {
        const left = only(own, 'status').find(({ unit }) => unitIn(after, unit)?.side === 1 && unitIn(after, unit)!.hp > 0)
        if (left) return { done: true, title: `${nameIn(after, left.unit)} is ${STATE[left.kind]}`, text: `That costs it a little health for ${left.turns} turns. But the good part comes when a friend joins in.`, at: { on: 'unit', unit: left.unit } }
        return hitsBy(own, me.id).length ? { title: 'It did not catch', text: 'Some abilities leave a mark, and not always. Read the card, and try again.' } : null
      },
    },
    {
      id: 'react',
      task: ({ battle, me }) => {
        const row = reactionRow(battle, me)
        const foe = unitIn(battle, row?.target)
        if (!row?.reaction || !foe?.status) return null
        const element = me.skills.find(({ id }) => id === row.action)?.element ?? me.elements[0]!
        return { title: row.reaction.name, text: `${foe.name} is ${STATE[foe.status.kind]}, and ${me.name} brings ${capital(element)}. Try ${actionName(me, row.action)} on it.`, at: pointAt(me, row) }
      },
      judge: ({ own, me, before, after }) => {
        const reaction = only(own, 'reaction').find(({ by }) => by === me.id)
        if (reaction) {
          const dealt = sumOf(hitsBy(own, me.id).filter(({ unit }) => unit === reaction.unit))
          const caught = only(own, 'status').find(({ unit }) => unit !== reaction.unit)
          return { done: true, covers: ['leave'], title: `${reaction.name}!`, text: `${dealt} in one go, and 20 Momentum.${caught ? ` The fire has jumped to ${nameIn(after, caught.unit)}, too.` : ' The forecast always names it first.'}`, at: { on: 'unit', unit: caught?.unit ?? reaction.unit } }
        }
        const missedRow = reactionRow(before, me)
        return missedRow && hitsBy(own, me.id).length ? { title: 'A plain hit', text: `Fine. But look for the word ${missedRow.reaction!.name} while you aim. That is the big one.` } : null
      },
    },
  ],
  meanwhile: ({ me, done }) => (done.includes('chain')
    ? { title: 'Not its moment', text: `${me.name} has nothing to add just now. A light Attack will do, or Guard.` }
    : { title: 'Catch your breath', text: 'A chain wants all of them rested, in one round. Fight on until they are.' }),
  bye: { title: 'That is a team', text: 'Chains, marks, reactions. Now finish it, together.' },
}
