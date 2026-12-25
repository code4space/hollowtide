import type { BattleView, UnitView } from '@hollowtide/contracts'
import { capital } from '../../../../lib/elements'
import { actionName, beatenWords, elementOfMove, foesIn, friendsIn, gentlest, hitsBy, nameIn, oneHit, only, plainOf, pointAt, readyRow, resistWords, unitIn } from '../read'
import type { Judged, Reply, Script } from '../types'

const weakRow = (battle: BattleView, me: UnitView) => gentlest(battle.forecast.filter((row) => row.effect === 'weak' && readyRow(me)(row)))
const elementOf = (me: UnitView, action: string) => me.skills.find(({ id }) => id === action)?.element ?? me.elements[0]!

const chipRow = (battle: BattleView, me: UnitView, foe: UnitView) => gentlest(battle.forecast.filter((row) => row.target === foe.id && row.effect === 'weak' && readyRow(me)(row)))
// Whoever can be reached, then whoever is nearest to breaking
const shaken = (battle: BattleView, me: UnitView) => foesIn(battle).filter(({ broken }) => !broken)
  .sort((a, b) => Number(Boolean(chipRow(battle, me, b))) - Number(Boolean(chipRow(battle, me, a))) || a.guard - b.guard)[0]

function weakHit({ own, me, after }: Judged): Reply | null {
  const hit = oneHit(hitsBy(own, me.id).filter(({ effect }) => effect === 'weak'))
  const [target, element] = [unitIn(after, hit?.unit), elementOfMove(own, me.id)]
  if (!hit || !target || !element) return null
  const why = beatenWords(element, target)
  return { done: true, title: 'Right where it hurts', text: `${hit.amount} instead of about ${plainOf(hit, element, target, me)}: ${why ? `${capital(element)} beats ${why}` : 'you found a soft spot'}.`, at: { on: 'unit', unit: target.id } }
}

function resisted({ events, after }: Judged): Reply | null {
  const hit = only(events, 'damage').find(({ effect, source, by }) => effect === 'resist' && source === 'hit' && by)
  const [target, attacker] = [unitIn(after, hit?.unit), unitIn(after, hit?.by)]
  if (!hit || !target || !attacker) return null
  const element = elementOfMove(events, attacker.id)
  const why = element && resistWords(element, target)
  if (!element || !why) return null
  return { title: target.side === 0 ? 'Barely felt it' : 'That one shrugged', text: `${hit.amount} instead of about ${plainOf(hit, element, target, attacker)}. ${why} does not mind ${capital(element)}.`, at: { on: 'unit', unit: target.id } }
}

export const elements: Script = {
  hello: { title: 'Everybody has one', text: 'A soft spot, I mean. This lesson is about finding it, and then being rude.' },
  steps: [
    {
      id: 'signs',
      task: ({ battle, me }) => {
        const row = weakRow(battle, me)
        const foe = unitIn(battle, row?.target)
        return foe ? { title: 'It says so itself', text: `"Weak" means this hit finds one. ${foe.name} fears ${foe.weakTo.map(capital).join(' and ')}, and always will.`, at: { on: 'weakness', unit: foe.id } } : null
      },
    },
    {
      id: 'weak',
      task: ({ battle, me }) => {
        const row = weakRow(battle, me)
        return row ? { title: 'Use it', text: `${actionName(me, row.action)} is ${capital(elementOf(me, row.action))}. ${nameIn(battle, row.target)} will hate it.`, at: pointAt(me, row) } : null
      },
      judge: (act) => weakHit(act) ?? { title: 'Fair enough', text: 'But that was no soft spot. Look for the word "Weak" while you aim.' },
    },
    {
      id: 'break',
      task: ({ battle, me, since }) => {
        const foe = shaken(battle, me)
        if (!foe) return null
        const row = chipRow(battle, me, foe)
        const left = foe.guard === 1 ? 'One shield' : `${foe.guard} shields`
        if (!since.length) return { title: 'Its Guard', text: `${left} on ${foe.name}. Every weak hit knocks one off. Knock them all off.`, at: { on: 'guard', unit: foe.id } }
        return row
          ? { title: `${left} to go`, text: `${actionName(me, row.action)} would find the soft spot of ${foe.name}.`, at: pointAt(me, row) }
          : { title: `${left} to go`, text: `${me.name} has nothing for ${foe.name}. Pass the time, somebody else will.`, at: { on: 'guard', unit: foe.id } }
      },
      judge: ({ own, after, me }) => {
        const broken = only(own, 'break').find(({ unit }) => unitIn(after, unit)?.side === 1)
        if (broken) return { done: true, title: 'Broken!', text: `${nameIn(after, broken.unit)} loses its turn, and every hit does 40% more until it is back up.`, at: { on: 'guard', unit: broken.unit } }
        const hits = hitsBy(own, me.id)
        const chipped = only(own, 'guard').some(({ unit }) => unitIn(after, unit)?.side === 1)
        return hits.length && !chipped ? { title: 'Not a scratch on the shields', text: 'A plain hit takes health, but leaves the Guard alone. Weak hits take both.' } : null
      },
    },
    {
      id: 'resist',
      task: ({ battle }) => {
        const pair = friendsIn(battle).flatMap((own) => foesIn(battle).filter((foe) => own.resists.includes(foe.elements[0]!)).map((foe) => ({ own, foe })))[0]
        if (!pair) return null
        const element = pair.foe.elements[0]!
        return { title: 'It works both ways', text: `${resistWords(element, pair.own)} beats ${capital(element)}, so ${pair.foe.name} does a third less to ${pair.own.name}.`, at: { on: 'unit', unit: pair.own.id } }
      },
    },
  ],
  remarks: [{ id: 'resisted', step: 'resist', hear: resisted }],
  meanwhile: ({ me }) => ({ title: 'Nothing soft in reach', text: `${me.name} has no answer to these two. Attack, or Guard, and let the others work.` }),
  bye: { title: 'Soft spots, shields', text: 'You have seen it all. Finish them, and the lesson is yours.' },
}
