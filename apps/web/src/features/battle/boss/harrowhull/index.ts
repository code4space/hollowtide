import type { BattleView, BossPhase } from '@hollowtide/contracts'
import { foesOf, isRaised } from '../figure'
import type { Giant, Look, Pose, SheetBook, SleeperShow } from '../types'
import { HarrowProps } from './HarrowProps'
import { SCENE } from './scene'
import SHEETS from './sheets.json'

const steps = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i}`)
const loop = (name: string, count: number, ms: number): Pose => ({ steps: steps(name, count), ms })
const hold = (name: string): Pose => ({ steps: [name], ms: 400, once: true })

const heldFriend = (battle: BattleView) => battle.units.find(({ side, hp, conditions }) => side === 0 && hp > 0 && conditions.some(({ id }) => id === 'held'))
const HATCH = 2
const LIGHTS: BossPhase = 3
const inLights = (name: string) => ({ phase }: Look) => (phase === LIGHTS ? `${name}-lit` : name)
const foot = { picture: (phase: BossPhase) => `burrow${phase}`, at: [-10, -14] as [number, number], w: 76, h: 22 }

const BURIED: Record<string, Pose> = {
  under: hold('down'), rise: { steps: ['down', 'sinking', 'hurt'], ms: 110, once: true }, down: { steps: ['sinking', 'down'], ms: 240, once: true },
}

// Pulls with the arms while Everybody Under winds up
const digsIn = ({ battle }: Look) => { const [lead] = foesOf(battle); return Boolean(lead && isRaised(lead)) }

const body: Giant = {
  kind: 'giant',
  sheet: ({ asleep, phase }) => (asleep ? 'end' : ({ 1: 'deck', 2: 'bare', 3: 'lit' } as const)[phase]),
  poses: {
    idle: loop('idle', 8, 190), rear: hold('rear'), lunge: hold('lunge'), swell: hold('swell'), burst: hold('burst'), hurt: hold('hurt'),
    daze: loop('daze', 2, 520), roar: loop('roar', 2, 110), dig: loop('dig', 2, 260),
    asleep: hold('blink'), wake: { steps: ['blink', 'blink', 'idle0'], ms: 170, once: true },
    settle: { steps: steps('settle', 5), ms: 420, once: true }, sleep: loop('sleep', 4, 620),
  },
  rest: ({ unit, battle, asleep }) => (asleep ? 'sleep' : unit.hp <= 0 ? 'hurt' : unit.broken || unit.status?.kind === 'sleep' ? 'daze' : isRaised(unit) || digsIn({ battle } as Look) ? 'dig' : 'idle'),
  at: () => [0, 0],
  box: [-66, -168, 128, 150],
  foot: { picture: (phase) => `bank${phase}`, at: [-160, -6], w: 320, h: 40 },
  eyes: {
    slit: ({ phase }) => (phase === 1 ? [19, 5] : [11, 3]), roam: 5, color: '#160a1f',
    isLit: (r, _g, b) => r > 180 && r - b > 90,
  },
}

const anchorArm: Giant = {
  kind: 'giant',
  sheet: inLights('anchorarm'),
  poses: {
    idle: loop('idle', 6, 200), raised: loop('raised', 4, 150), open: loop('open', 4, 300), back: hold('back'), sweep: hold('sweep'),
    lift: hold('lift'), drop: hold('drop'), hurt: hold('hurt'), ...BURIED,
  },
  rest: (look) => (look.unit.hp <= 0 ? 'down' : look.unit.broken ? 'open' : isRaised(look.unit) ? 'raised' : digsIn(look) ? 'sweep' : 'idle'),
  at: ({ wide }) => (wide ? [-120, 18] : [-58, 34]),
  box: [-40, -132, 90, 132],
  root: 28,
  foot,
}

const hatchArm: Giant = {
  kind: 'giant',
  sheet: inLights('hatcharm'),
  poses: {
    idle: loop('idle', 6, 210), grope: loop('grope', 4, 160), grip: loop('grip', 4, 220), open: loop('open', 4, 300), back: hold('back'), slam: hold('slam'),
    grab: hold('grab'), squeeze: hold('squeeze'), hurt: hold('hurt'), ...BURIED,
  },
  rest: (look) => (look.unit.hp <= 0 ? 'down' : look.unit.broken ? 'open' : heldFriend(look.battle) ? 'grip' : isRaised(look.unit) ? 'grope' : digsIn(look) ? 'slam' : 'idle'),
  at: ({ wide }) => (wide ? [82, 20] : [46, 38]),
  box: [-58, -122, 108, 122],
  root: 28,
  foot,
}

export const HARROWHULL: SleeperShow = {
  id: 'harrowhull',
  track: 'harrowhull',
  sheets: SHEETS as unknown as SheetBook,
  figures: [body, anchorArm, hatchArm],
  stands: { wide: { share: 0.68, lift: 40 }, narrow: { share: 0.5, sink: 14, face: 124 } },
  scene: SCENE,
  moves: {
    inkBroadside: { poses: ['swell', 'burst', 'burst'], ms: [360, 300], heavy: true },
    loosePlanks: { poses: ['rear', 'lunge', 'lunge'], ms: [300, 240] },
    dragAnchor: { poses: ['back', 'sweep', 'sweep'], ms: [260, 200] },
    anchorDrop: { poses: ['lift', 'drop', 'drop'], ms: [260, 240], lead: ['rear', 'roar', 'idle'], sounds: { strike: 'harrowAnchorFalls' }, heavy: true },
    slamHatch: { poses: ['back', 'slam', 'slam'], ms: [260, 180] },
    haulIn: { poses: ['grope', 'grab', 'grip'], ms: [260, 220], lead: ['idle', 'lunge', 'idle'], sounds: { strike: 'harrowGrips' } },
    squeeze: { poses: ['grip', 'squeeze', 'squeeze'], ms: [140, 220], sounds: { strike: 'harrowGrips' } },
    everybodyUnder: { poses: ['dig', 'roar', 'roar'], ms: [900, 700], sounds: { ready: 'harrowPulls', strike: 'harrowSeaReturns' }, heavy: true },
  },
  tells: {
    anchorDrop: { picture: 'anchor', sound: 'harrowAnchorUp', answered: 'harrowAnchorSticks', guards: true },
    haulIn: { picture: 'hand', sound: 'harrowGropes' },
    everybodyUnder: { picture: 'wave', sound: 'harrowPulls' },
  },
  moments: {
    entrance: [
      { poses: ['asleep', 'under', 'under'], ms: 1100, cry: 'sleepy' },
      { poses: ['wake', 'under', 'under'], ms: 1100, sound: 'harrowStirs', zoom: 1.5 },
      { poses: ['rear', 'rise', 'rise'], ms: 620, sound: 'harrowBreaks', shake: 'big' },
      { poses: ['roar', 'raised', 'grope'], ms: 1700, sound: 'harrowRoar', shake: 'big', card: true },
    ],
    greeting: [{ poses: ['asleep', 'under', 'under'], ms: 300 }, { poses: ['roar', 'rise', 'rise'], ms: 1300, sound: 'harrowRoar', shake: 'big', card: true }],
    phases: {
      2: [{ poses: ['swell'], ms: 760, sound: 'harrowStirs', shake: 'small', zoom: 1.2 }, { poses: ['roar', 'raised', 'grope'], ms: 1900, sound: 'harrowBreaks', cry: 'grow', shake: 'big' }],
      3: [{ poses: ['rear'], ms: 760, sound: 'harrowSeaReturns', shake: 'small', zoom: 1.2 }, { poses: ['roar', 'raised', 'grope'], ms: 1900, sound: 'harrowRoar', shake: 'big' }],
    },
    end: [{ poses: ['settle', 'down', 'down'], ms: 2300, sound: 'harrowSleeps', shake: 'small' }, { poses: ['sleep', 'down', 'down'], ms: 2100, cry: 'sleepy', zoom: 1.12 }],
    gloats: { poses: ['roar', 'raised', 'grope'], ms: 900, sound: 'harrowRoar' },
  },
  draws: ['anchor'],
  holds: (battle) => {
    const friend = heldFriend(battle)
    const arm = foesOf(battle)[HATCH]
    return friend && arm && arm.hp > 0 ? { unit: friend.id, by: arm.id, spot: 'grip' } : null
  },
  Props: HarrowProps,
}
