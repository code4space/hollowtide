import type { BattleEvent, BattleView, CommandId, Element, StatusKind } from '@hollowtide/contracts'
import type { SoundName } from '../../audio/AudioManager'
import { commandIcon, reactionIcon, uiIcon, weatherIcon } from '../../lib/art'
import { chainSound, damageBeat, type Around } from './damageBeat'
import { defeatOf, defeatSound, fallTime } from './stage/defeat/styles'
import type { Action, Beat, EffectKind, Popup, PopupTone } from './frame'
import { quirkBeat } from './quirkBeat'
import { CONDITION_NAMES, EFFECT_TEXT, HARMFUL, unitName } from './state'

const SHORT = 30
const MEDIUM = 280
const LONG = 420

const STATUS_ELEMENT: Record<StatusKind, Element> = { burn: 'ember', poison: 'venom', chill: 'frost', shock: 'spark', sleep: 'gloom' }
const STATUS_WORD: Record<StatusKind, string> = { burn: 'Burn', poison: 'Poison', chill: 'Chill', shock: 'Shock', sleep: 'Sleep' }
const HEALED_BY = { heartstring: ' along the string', threads: ' from the threads' } as const
const ORDER_SOUND: Record<CommandId, SoundName> = {
  press: 'commandPress', brace: 'commandBrace', mend: 'commandMend', gap: 'commandGap', toll: 'commandToll', notYet: 'commandNotYet',
  allHands: 'commandAllHands', comeAbout: 'commandComeAbout', turnTide: 'commandTurnTide',
}
const SKIP_WORD = { broken: 'Reeling', sleep: 'Asleep', shock: 'Shocked', held: 'Held fast' } as const

export function describe(event: BattleEvent, battle: BattleView, action?: Action, around?: Around): Beat {
  const name = 'unit' in event ? unitName(battle, event.unit) : ''
  const popup = (text: string, tone: PopupTone, extra: Partial<Popup> = {}) =>
    'unit' in event ? { unit: event.unit, text, tone, ...extra } : undefined
  const at = (kind: EffectKind, element?: Element) => ('unit' in event ? [{ kind, to: [event.unit], element }] : undefined)
  const weightOf = (amount: number) => ('unit' in event ? amount / (battle.units.find(({ id }) => id === event.unit)?.maxHp ?? amount) : 0)

  switch (event.t) {
    case 'round':
      return { message: `Round ${event.round}`, callout: { kind: 'plain', text: `Round ${event.round}` }, duration: 260 }
    case 'turn':
      return { message: `${name}'s turn.`, duration: 90 }
    case 'move':
      return { message: '', duration: 0 }
    case 'damage':
      return damageBeat(event, battle, action, around)
    case 'tick':
      return {
        message: `${name} takes ${event.amount} ${event.kind} damage.`, popup: popup(`${event.amount}`, 'status', { icon: event.kind, weight: weightOf(event.amount) }),
        hurt: event.unit, sound: 'status', effects: at('burst', STATUS_ELEMENT[event.kind]), duration: MEDIUM + 40,
      }
    case 'miss':
      return { message: `${name} avoided the attack.`, popup: popup('Miss', 'miss'), sound: 'miss', duration: MEDIUM }
    case 'heal':
      if (event.amount <= 0) return { message: '', duration: 0 }
      return {
        message: `${name} recovers ${event.amount} HP${event.via ? HEALED_BY[event.via] : ''}.`,
        popup: popup(`+${event.amount}`, 'heal', { weight: weightOf(event.amount), label: event.via && CONDITION_NAMES[event.via] }),
        sound: 'heal', effects: at('heal'), duration: MEDIUM,
      }
    case 'barrier':
      return event.amount > 0
        ? { message: `${name} raises a barrier of ${event.amount}.`, popup: popup(`+${event.amount}`, 'barrier'), sound: 'barrier', effects: at('shield'), duration: MEDIUM }
        : { message: `${name}'s barrier is gone.`, sound: 'shatter', effects: at('shatter'), duration: MEDIUM }
    case 'caught': {
      const catcher = event.how === 'glass' ? `${unitName(battle, event.by)}'s glass takes` : `The threads around ${name} catch`
      return {
        message: `${catcher} ${event.amount} of it.`, popup: { unit: event.how === 'glass' ? event.by : event.unit, text: `${event.amount}`, tone: 'barrier', label: 'Caught' },
        sound: 'barrier', effects: [{ kind: 'shield', to: [event.how === 'glass' ? event.by : event.unit] }], duration: 200,
      }
    }
    case 'tip':
      return event.up
        ? { message: `${name} is back up with ${event.hp} HP.`, popup: popup('Back up', 'heal'), sound: 'grow', effects: at('rise'), duration: LONG }
        : { message: `${name} tips over, but is not out yet.`, popup: popup('Tipped over', 'debuff'), sound: 'debuff', effects: at('sink'), shake: 'small', duration: LONG }
    case 'guard':
      return { message: `${name} guard: ${event.guard}.`, duration: 0 }
    case 'break':
      return {
        message: `${name}'s guard broke!`, callout: { kind: 'break', text: 'Guard broken' }, sound: 'guardBreak',
        effects: at('unguard'), stop: 150, shake: 'big', crack: event.unit, flash: { color: '#fff0b8', strength: 0.4 }, duration: 660,
      }
    case 'recover':
      return { message: `${name} recovered its guard.`, popup: popup('Guard up', 'buff'), sound: 'buff', effects: at('shield'), duration: 200 }
    case 'status':
      return {
        message: `${name} is afflicted by ${event.kind}.`, popup: popup(STATUS_WORD[event.kind], 'status', { icon: event.kind }), sound: 'status',
        effects: at('burst', STATUS_ELEMENT[event.kind]), duration: MEDIUM,
      }
    case 'condition': {
      const bad = HARMFUL.includes(event.id)
      return {
        message: `${name}: ${CONDITION_NAMES[event.id]}.`, popup: popup(CONDITION_NAMES[event.id], bad ? 'debuff' : 'buff', { icon: event.id }),
        sound: bad ? 'debuff' : 'buff', effects: at(bad ? 'sink' : 'rise'), duration: 220,
      }
    }
    case 'conditionEnd':
      return { message: `${CONDITION_NAMES[event.id]} on ${name} wears off.`, duration: SHORT }
    case 'cured':
      return { message: `${name} is cured of ${event.kind}.`, duration: 60 }
    case 'skip':
      return { message: `${name} cannot act (${event.reason}).`, popup: popup(SKIP_WORD[event.reason], 'miss'), duration: MEDIUM }
    case 'effect': {
      const sound: SoundName = event.name === 'taunt' ? 'roar' : event.name === 'focus' ? 'grow' : 'buff'
      return { message: `${name} ${EFFECT_TEXT[event.name]}.`, sound, effects: at('rise'), duration: 240 }
    }
    case 'reaction':
      return {
        message: `${event.name}!`, callout: { kind: 'reaction', text: event.name, icon: reactionIcon(event.id), element: action?.element ?? undefined },
        sound: 'weak', effects: at('reaction', action?.element ?? undefined), duration: 340,
      }
    case 'trait':
      return { message: `${name}: ${event.name}.`, tag: { unit: event.unit, text: event.name }, duration: 150 }
    case 'weather':
      return weatherBeat(event.weather)
    case 'pressure':
      // it rises every round, explain it once
      if (battle.pressure > 0) return { message: `The tide rises to +${event.percent}% damage.`, sound: 'wave', duration: 120 }
      return {
        message: `The tide is rising. Every hit deals ${event.percent}% more damage.`, sound: 'wave',
        callout: { kind: 'tide', text: 'The tide is rising', detail: `Every hit deals ${event.percent}% more`, icon: uiIcon('tideGauge') }, duration: 620,
      }
    case 'order': {
      const sooner = event.change === 'hurried'
      return { message: sooner ? `${name} acts sooner.` : `${name} is held back.`, popup: popup(sooner ? 'Sooner' : 'Later', sooner ? 'buff' : 'debuff'), duration: 180 }
    }
    case 'momentum':
    case 'resolve':
      return { message: '', duration: 0 }
    case 'command':
      return {
        message: `${event.side === 0 ? 'You call' : 'The other captain calls'}: ${event.name}.`, callout: { kind: 'command', text: event.name, detail: event.side === 0 ? 'You give the word' : 'Their captain gives the word', icon: commandIcon(event.id) },
        sound: ORDER_SOUND[event.id], duration: 660,
        show: { id: event.id, element: null, caster: event.unit, target: event.target ?? undefined, phase: 'sketch' },
      }
    case 'chain':
      return { message: `Chain of ${event.links} on ${name}.`, popup: popup(`Chain x${event.links}`, 'buff'), sound: chainSound(event.links), duration: 160 }
    case 'summon':
      return summonBeat(event, battle)
    case 'revive':
      return { message: `${name} stands up again with ${event.hp} HP.`, popup: popup('Back up', 'heal'), sound: 'revive', effects: at('rise'), duration: 620 }
    case 'faint':
      return faintBeat(event.unit, battle)
    case 'quirk':
      return quirkBeat(event, battle)
    case 'boss':
      return bossBeat(event, battle)
    case 'stage':
      return { message: '', duration: 0 }
    case 'tell':
      return { message: `${event.text} ${name} raises ${event.name}.`, callout: { kind: 'plain', text: event.name }, sound: 'sleeperTell', effects: at('rise'), duration: 720 }
    case 'answered':
      return { message: event.text, callout: { kind: 'answered', text: 'Answered!', detail: event.text }, sound: 'sleeperAnswered', duration: 780 }
    case 'phase':
      return { message: `${event.name}. ${event.text}`, callout: { kind: 'plain', text: event.name }, sound: 'roar', shake: 'big', duration: 1400 }
    case 'arrive':
      return { message: `${event.name} appears.`, callout: { kind: 'plain', text: event.name }, sound: 'grow', effects: at('rise'), duration: 620 }
    case 'rewind':
      return {
        message: 'Everybody has the health again that they had then.', callout: { kind: 'plain', text: 'Back to how it was' }, sound: 'revive',
        effects: [{ kind: 'rise', to: event.units.map(({ unit }) => unit) }], duration: 900,
      }
    case 'end':
      return endBeat(event.winner === 0, battle)
  }
}

// The camera takes a step towards whoever falls
export const FELLED = { zoom: 1.16, ms: 160, stop: 110 }
// How much of a fall everybody waits for
const WATCHED = 0.72
const isLast = (battle: BattleView, id: string) => {
  const side = battle.units.find((unit) => unit.id === id)?.side
  return battle.units.every((unit) => unit.side !== side || unit.id === id || unit.hp <= 0)
}

function faintBeat(id: string, battle: BattleView): Beat {
  const unit = battle.units.find((one) => one.id === id)
  const style = defeatOf(unit?.sprite ?? '')
  const great = unit?.boss ?? false
  const last = isLast(battle, id)
  const name = unitName(battle, id)
  return {
    message: `${name} fainted.`, sound: defeatSound(style), fall: { unit: id, style, great },
    callout: last ? undefined : { kind: 'fall', text: unit?.name ?? '', detail: unit?.side === 0 ? 'cannot go on' : 'is out of the fight' },
    camera: { on: [id], zoom: great ? 1.3 : last ? 1.35 : FELLED.zoom, ms: 300 },
    duration: Math.round(fallTime(style, great) * 1000 * (last || great ? 1 : WATCHED)),
  }
}

function summonBeat({ how, summon }: Extract<BattleEvent, { t: 'summon' }>, battle: BattleView): Beat {
  const helper = { summon, how }
  if (how === 'comes') return { helper, message: `${unitName(battle, summon.owner)} calls ${summon.name}. ${summon.description}.`, callout: { kind: 'plain', text: summon.name, detail: summon.description }, sound: 'summonIn', duration: 620 }
  if (how === 'acts') return { helper, message: `${summon.name} joins in.`, sound: 'summonAct', duration: 180 }
  return { helper, message: `${summon.name} leaves.`, sound: 'summonOut', duration: 240 }
}

function endBeat(won: boolean, { units }: BattleView): Beat {
  const winners = units.filter(({ side, hp }) => (side === 0) === won && hp > 0).map(({ id }) => id)
  return {
    message: won ? 'You win the battle!' : 'You lost the battle.', ending: won ? 'won' : 'lost', cinema: won ? 0.25 : 0.55,
    camera: winners.length ? { on: winners, zoom: won ? 1.22 : 1.08, ms: 500 } : undefined, duration: won ? 1560 : 1700,
  }
}

function weatherBeat(weather: Extract<BattleEvent, { t: 'weather' }>['weather']): Beat {
  if (!weather) return { message: 'The sky clears.', callout: { kind: 'plain', text: 'The sky clears' }, sweep: 'clear', sound: 'wind', duration: 420 }
  const [element] = weather.elements
  return {
    message: `${weather.name}. ${weather.description}.`, sweep: weather.id, sound: 'wind', duration: 760,
    callout: { kind: 'weather', text: weather.name, detail: weather.description, icon: weatherIcon(weather.id), element },
  }
}

const BOSS_SOUNDS: Record<string, SoundName> = { 'Tolling Bell': 'bell', 'The Held Tide': 'wave', 'Turning Wind': 'wind' }

function bossBeat({ text, boss }: Extract<BattleEvent, { t: 'boss' }>, battle: BattleView): Beat {
  if (!text) return { message: '', duration: 0 }
  const shift = battle.boss?.phase === 1 && boss.phase === 2
  return {
    message: text, callout: { kind: shift ? 'shift' : 'boss', text }, shift, sound: shift ? 'roar' : (BOSS_SOUNDS[boss.name] ?? 'roar'),
    shake: shift ? 'big' : undefined, duration: shift ? 1200 : 800,
  }
}
