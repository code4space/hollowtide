import type { BattleEvent, BattleView, Element, UnitView } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'
import { blowOf } from './blow'
import { blowSounds } from './blowSounds'
import type { Action, Beat, Effect, Popup, SoundCue } from './frame'
import { isLow } from './stage/low'
import { massOf } from './stage/mass'
import { unitName } from './state'

type Damage = Extract<BattleEvent, { t: 'damage' }>
type Source = Damage['source']

// What the events around a blow add to it
export interface Around {
  // Blows of the same move on this body so far
  nth?: number
  // Links of a chain it closes
  links?: number
  // Points of Guard it costs
  chipped?: number
}

const EFFECT_NOTE = { normal: '', weak: ' Weak point!', resist: ' Resisted.' } as const
export const CHAIN_SOUND: Record<number, SoundName> = { 2: 'chain2', 3: 'chain3' }
export const chainSound = (links: number): SoundName => CHAIN_SOUND[links] ?? 'chain4'

// Damage without a direct blow
const SOURCE: Partial<Record<Source, { label: string; element?: Element }>> = {
  thorns: { label: 'Thorns', element: 'bloom' }, boss: { label: '', element: 'stone' }, reaction: { label: 'Reaction' }, fuse: { label: 'Fuse', element: 'ember' },
  seed: { label: 'Seeded', element: 'bloom' }, recoil: { label: 'Recoil' }, counter: { label: 'Counter' }, link: { label: 'Shared' }, assist: { label: 'Assist' },
  storm: { label: 'Storm', element: 'spark' }, splinters: { label: 'Splinters', element: 'frost' },
}
// Paid back, not shared
const LABEL: Record<string, string> = { asItShouldHaveGone: 'Repaid' }
const VERDICT = { normal: undefined, weak: 'weak', resist: 'resist' } as const

function popupOf({ unit, amount, crit, effect, source }: Damage, { action, share, stopped, links }: { action?: Action; share: number; stopped: boolean; links?: number }): Popup {
  const label = crit ? 'Critical' : (source === 'link' && LABEL[action?.skillId ?? '']) || SOURCE[source]?.label || undefined
  const shared = { unit, text: `${amount}`, weight: share, chain: links }
  if (stopped) return { ...shared, tone: 'barrier', label: 'Blocked' }
  return {
    ...shared, tone: crit ? 'crit' : effect, label, aside: source !== 'hit' && source !== 'boss',
    match: effect === 'normal' ? undefined : { effect, element: action?.element ?? undefined },
  }
}

export function damageBeat(event: Damage, battle: BattleView, action?: Action, { nth = 0, links, chipped = 0 }: Around = {}): Beat {
  const { unit: id, amount, absorbed, crit, effect, source } = event
  const struck: UnitView | undefined = battle.units.find((unit) => unit.id === id)
  const share = amount / (struck?.maxHp ?? amount)
  const shattered = absorbed > 0 && event.barrier === 0
  const stopped = absorbed >= amount
  const ultimate = action?.style === 'ultimate'
  const element = SOURCE[source]?.element ?? action?.element ?? undefined
  const blow = blowOf({ share, crit, stopped, ultimate, weak: effect === 'weak', resisted: effect === 'resist' })
  const by = source === 'hit' ? action?.unit : undefined

  const effects: Effect[] = [
    { kind: stopped ? 'shield' : 'impact', to: [id], from: by, element, power: blow.power },
    ...(shattered ? [{ kind: 'shatter' as const, to: [id] }] : []),
    ...(chipped > 0 ? [{ kind: 'chips' as const, to: [id], from: by, power: chipped }] : []),
  ]
  const sounds: SoundCue[] = [
    ...blowSounds({ heft: blow.heft, element, mass: massOf(struck?.sprite ?? ''), nth, side: struck?.side ?? 1, stopped, resisted: effect === 'resist' }),
    ...(chipped > 0 ? [{ name: 'guardChip' as const, delay: 50 }] : []),
    ...(links ? [{ name: chainSound(links), delay: 110 }] : []),
    ...(struck && struck.side === 0 && !isLow(struck) && isLow({ ...struck, hp: event.hp }) ? [{ name: 'lowHealth' as const, delay: 260 }] : []),
  ]
  return {
    message: `${unitName(battle, id)} takes ${amount} damage.${crit ? ' Critical hit!' : ''}${EFFECT_NOTE[effect]}${absorbed > 0 ? ` ${absorbed} absorbed by barrier.` : ''}`,
    popup: popupOf(event, { action, share, stopped, links }),
    hurt: id, blow, stop: blow.stop, shake: blow.shake, duration: blow.duration,
    sound: shattered ? 'shatter' : stopped ? undefined : crit ? 'crit' : VERDICT[effect],
    sounds, effects,
  }
}
