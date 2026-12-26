import type { BattleView, BossPhase } from '@hollowtide/contracts'
import { foesOf } from '../figure'
import type { Giant, Look, Pose, SheetBook, SleeperShow } from '../types'
import { clockBeats, countAlong } from './clock'
import { DIAL } from './dial'
import { HoroProps } from './HoroProps'
import { SCENE } from './scene'
import SHEETS from './sheets.json'

const steps = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i}`)
const loop = (name: string, count: number, ms: number): Pose => ({ steps: steps(name, count), ms })
const hold = (name: string): Pose => ({ steps: [name], ms: 400, once: true })

// Hangs in its works until somebody has wound it up again
const hasStopped = ({ boss }: BattleView, broken: boolean) => broken || (boss?.phase !== 3 && !boss?.gauge)

function rest({ unit, battle, asleep }: Look) {
  if (asleep) return 'sleep'
  if (unit.hp <= 0) return 'hurt'
  if (hasStopped(battle, unit.broken)) return 'jam'
  if (unit.status?.kind === 'sleep') return 'doze'
  return battle.boss?.omen || unit.intent?.raised ? 'raised' : 'idle'
}

const turtle: Giant = {
  kind: 'giant',
  sheet: ({ asleep, phase }) => (asleep ? 'end' : ({ 1: 'calm', 2: 'works', 3: 'late' } as const)[phase]),
  poses: {
    // One tick and one tock
    idle: loop('idle', 8, 188), raised: loop('up', 4, 188), lifts: { steps: ['lift', 'up0', 'up1'], ms: 130, once: true }, ring: { steps: ['up0', 'ring'], ms: 150, once: true },
    toll: hold('toll'), heave: hold('heave'), slam: hold('slam'), grind: loop('grind', 3, 80), wind: loop('wind', 2, 170),
    stuck: hold('stuck'), jam: loop('jam', 2, 760), hurt: hold('hurt'), roar: loop('roar', 2, 130), gather: hold('gather'),
    doze: hold('gather'), asleep: hold('gather'), wake: { steps: ['gather', 'gather', 'blink', 'idle0', 'blink', 'idle0'], ms: 170, once: true },
    settle: { steps: steps('settle', 5), ms: 420, once: true }, sleep: loop('sleep', 4, 640),
  },
  rest,
  at: () => [0, 0],
  box: [-126, -150, 246, 146],
  foot: { picture: (phase: BossPhase) => `bank${phase}`, at: [-164, -18], w: 320, h: 40 },
  eyes: { slit: () => [3.5, 4], roam: 4, color: '#17102c', isLit: (r, g, b) => b > 165 && r > 105 && b - g > 14 },
  overlay: DIAL,
}

export const HOROLOGGERHEAD: SleeperShow = {
  id: 'horologgerhead',
  track: 'horologgerhead',
  sheets: SHEETS as unknown as SheetBook,
  figures: [turtle],
  stands: { wide: { share: 0.68, lift: 40 }, narrow: { share: 0.49, sink: 10, face: 150 } },
  scene: SCENE,
  moves: {
    slowPaddle: { poses: ['heave', 'slam', 'slam'], ms: [460, 200], sounds: { ready: 'horoHeaves', strike: 'horoSlaps' } },
    gearTeeth: { poses: ['grind', 'grind', 'grind'], ms: [300, 300], sounds: { ready: 'horoGrinds' } },
    windUp: { poses: ['wind', 'wind', 'wind'], ms: [200, 420], sounds: { ready: 'horoWinds' } },
    turnBack: { poses: ['raised', 'ring', 'ring'], ms: [240, 300], sounds: { strike: 'horoStrikes' } },
    twelfthStroke: { poses: ['raised', 'toll', 'toll'], ms: [640, 1050], sounds: { ready: 'horoHandUp', strike: 'horoTwelfth' } },
  },
  tells: {
    turnBack: { picture: 'clock', sound: 'horoHandUp' },
    twelfthStroke: { picture: 'clock', sound: 'horoHandUp' },
  },
  moments: {
    entrance: [
      { poses: ['asleep'], ms: 1000, cry: 'sleepy' },
      { poses: ['wake'], ms: 1150, sound: 'horoStirs', zoom: 1.4 },
      { poses: ['ring'], ms: 900, sound: 'horoOne', shake: 'small' },
      { poses: ['roar'], ms: 1800, sound: 'horoRoar', shake: 'big', card: true },
    ],
    greeting: [{ poses: ['asleep'], ms: 300 }, { poses: ['roar'], ms: 1300, sound: 'horoRoar', shake: 'big', card: true }],
    phases: {
      2: [{ poses: ['gather'], ms: 760, sound: 'horoStirs', shake: 'small', zoom: 1.2 }, { poses: ['roar'], ms: 1900, sound: 'horoOpens', cry: 'grow', shake: 'big' }],
      3: [{ poses: ['roar'], ms: 940, sound: 'horoLetsGo', zoom: 1.2 }, { poses: ['roar'], ms: 1800, sound: 'horoRoar', shake: 'big' }],
    },
    end: [{ poses: ['settle'], ms: 2300, sound: 'horoSleeps', shake: 'small' }, { poses: ['sleep'], ms: 2200, cry: 'sleepy', zoom: 1.12 }],
    gloats: { poses: ['ring'], ms: 900, sound: 'horoOne' },
  },
  Props: HoroProps,
  beats: clockBeats,
  retell: countAlong,
  hushed: (battle) => { const lead = foesOf(battle)[0]; return Boolean(lead && lead.hp > 0 && hasStopped(battle, lead.broken)) },
}
