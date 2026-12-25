import type { BattleEvent, BattleView, Element } from '@hollowtide/contracts'
import type { Action, Popup } from './frame'
import type { Beat } from './move'
import { unitName } from './state'

type Damage = Extract<BattleEvent, { t: 'damage' }>
type Source = Damage['source']

const EFFECT_NOTE = { normal: '', weak: ' Weak point!', resist: ' Resisted.' } as const
const HIT_SOUND = { normal: 'hit', weak: 'weak', resist: 'resist' } as const
const STOP = { light: 60, heavy: 90 }

// Damage without a direct blow
const SOURCE: Partial<Record<Source, { label: string; element?: Element }>> = {
  thorns: { label: 'Thorns', element: 'bloom' }, boss: { label: '', element: 'stone' }, reaction: { label: 'Reaction' }, fuse: { label: 'Fuse', element: 'ember' },
  seed: { label: 'Seeded', element: 'bloom' }, recoil: { label: 'Recoil' }, counter: { label: 'Counter' }, link: { label: 'Shared' }, assist: { label: 'Assist' },
  storm: { label: 'Storm', element: 'spark' },
}

export function damageBeat(event: Damage, battle: BattleView, action?: Action): Beat {
  const { unit: id, amount, absorbed, crit, effect, source } = event
  const share = amount / (battle.units.find((unit) => unit.id === id)?.maxHp ?? amount)
  const shattered = absorbed > 0 && event.barrier === 0
  const stopped = absorbed >= amount
  const finisher = action?.style === 'finisher'
  const heavy = crit || finisher || source === 'boss' || share >= 0.3
  const element = SOURCE[source]?.element ?? action?.element ?? undefined
  const label = crit ? 'Critical' : (effect === 'weak' ? 'Weak' : effect === 'resist' ? 'Resists' : SOURCE[source]?.label) || undefined
  const popup: Popup = stopped
    ? { unit: id, text: `${amount}`, tone: 'barrier', label: 'Blocked', weight: share }
    : { unit: id, text: `${amount}`, tone: crit ? 'crit' : effect, label, weight: share }

  return {
    message: `${unitName(battle, id)} takes ${amount} damage.${crit ? ' Critical hit!' : ''}${EFFECT_NOTE[effect]}${absorbed > 0 ? ` ${absorbed} absorbed by barrier.` : ''}`,
    popup,
    hurt: id,
    stop: heavy ? STOP.heavy : STOP.light,
    sound: shattered ? 'shatter' : stopped ? 'barrier' : crit ? 'crit' : HIT_SOUND[effect],
    effects: [
      { kind: 'burst', to: [id], element, strong: heavy || action?.signature },
      ...(finisher ? [{ kind: 'signature' as const, to: [id], from: id, element, skillId: 'finisher' }] : []),
      ...(shattered ? [{ kind: 'shatter' as const, to: [id] }] : []),
    ],
    shake: heavy ? 'big' : share >= 0.12 ? 'small' : undefined,
    duration: finisher ? 760 : heavy ? 520 : 400,
  }
}
