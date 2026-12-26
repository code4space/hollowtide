import { isRaised } from '../figure'
import type { Giant, Pose, SheetBook, SleeperShow } from '../types'
import { SCENE, UP } from './scene'
import SHEETS from './sheets.json'
import { TempestProps } from './TempestProps'

const steps = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i}`)
const loop = (name: string, count: number, ms: number): Pose => ({ steps: steps(name, count), ms })
const hold = (name: string): Pose => ({ steps: [name], ms: 400, once: true })

const eel: Giant = {
  kind: 'giant',
  sheet: ({ asleep, phase }) => (asleep ? 'end' : ({ 1: 'low', 2: 'aloft', 3: 'eye' } as const)[phase]),
  poses: {
    // Three short, one long, and then it listens
    idle: loop('idle', 12, 180),
    rear: hold('rear'), lunge: hold('lunge'), swell: hold('swell'), burst: hold('burst'), hurt: hold('hurt'),
    roar: loop('roar', 2, 130), pull: loop('pull', 2, 300), call: { steps: ['idle0', 'idle1', 'idle0', 'idle1', 'idle0', 'idle1', 'roar0'], ms: 120, once: true },
    struck: { steps: ['struck0', 'struck1', 'struck0', 'struck1'], ms: 190, once: true }, drop: hold('drop'), daze: loop('daze', 4, 240),
    cloud: hold('cloud0'), peeps: { steps: ['cloud0', 'cloud0', 'cloud1'], ms: 420, once: true }, clears: { steps: ['cloud1', 'cloud2', 'rear'], ms: 190, once: true },
    // Not a sound, it only looks
    stare: { steps: ['idle0'], ms: 400 },
    settle: { steps: steps('settle', 5), ms: 420, once: true }, sleep: loop('sleep', 4, 680),
  },
  rest: ({ unit, asleep }) => (asleep ? 'sleep' : unit.hp <= 0 ? 'hurt' : unit.broken || unit.status?.kind === 'sleep' ? 'daze' : isRaised(unit) ? 'pull' : 'idle'),
  at: ({ phase, unit, asleep }) => [0, asleep || unit.broken ? 0 : UP[phase]],
  box: [-118, -128, 176, 126],
  foot: { picture: (phase) => `bank${phase}`, at: [-200, -30], w: 520, h: 84 },
  eyes: { slit: () => [3, 4], roam: 4, color: '#0c1230', isLit: (r, g, b) => b > 190 && g > 130 && b - r > 6 },
}

export const TEMPESTEEL: SleeperShow = {
  id: 'tempesteel',
  track: 'tempesteel',
  sheets: SHEETS as unknown as SheetBook,
  figures: [eel],
  stands: { wide: { share: 0.68, lift: 40 }, narrow: { share: 0.56, sink: 16, face: 134 } },
  scene: SCENE,
  moves: {
    // The other end of it does the work
    tailSnap: { poses: ['rear', 'rear', 'stare'], ms: [420, 260], sounds: { strike: 'tempestTail' } },
    coldCurrent: { poses: ['swell', 'burst', 'burst'], ms: [420, 300], sounds: { strike: 'tempestBreath' } },
    // The bolt itself is the long one
    lightning: { poses: ['call', 'roar', 'stare'], ms: [760, 260], sounds: { ready: 'tempestCalls', strike: 'tempestBolt' } },
    wholeSky: { poses: ['pull', 'roar', 'roar'], ms: [900, 760], sounds: { ready: 'tempestGathers', strike: 'tempestSkyFalls' } },
  },
  tells: {
    wholeSky: { picture: 'bolt', sound: 'tempestGathers' },
  },
  moments: {
    entrance: [
      { poses: ['cloud'], ms: 1500, sound: 'tempestCalls' },
      { poses: ['peeps'], ms: 1300, sound: 'tempestStirs', zoom: 1.4 },
      { poses: ['clears'], ms: 560, sound: 'tempestUp', shake: 'small' },
      { poses: ['roar'], ms: 1600, sound: 'tempestRoar', shake: 'big', card: true },
    ],
    greeting: [{ poses: ['clears'], ms: 460, sound: 'tempestStirs' }, { poses: ['roar'], ms: 1250, sound: 'tempestRoar', shake: 'big', card: true }],
    phases: {
      2: [{ poses: ['rear'], ms: 640, sound: 'tempestUp', shake: 'small' }, { poses: ['roar'], ms: 2100, sound: 'tempestRoar', shake: 'big' }],
      3: [{ poses: ['pull'], ms: 700, sound: 'tempestGathers', shake: 'small', zoom: 1.15 }, { poses: ['stare'], ms: 2100, sound: 'tempestHush' }],
    },
    answered: {
      lightning: [
        { poses: ['struck'], ms: 760, sound: 'tempestFound', shake: 'small', zoom: 1.12 },
        { poses: ['drop'], ms: 420 },
        { poses: ['daze'], ms: 1500, sound: 'tempestPiano', shake: 'big' },
      ],
    },
    end: [{ poses: ['settle'], ms: 2300, sound: 'tempestSleeps', shake: 'small' }, { poses: ['sleep'], ms: 2300, cry: 'sleepy', zoom: 1.1 }],
    gloats: { poses: ['roar'], ms: 900, sound: 'tempestRoar' },
  },
  hears: ({ boss: before }, { boss: after }) => {
    const [had, has] = [before, after].map((boss) => boss?.sleeper?.marks.length ?? 0) as [number, number]
    return has && !had ? 'tempestCalls' : 'tempestMoves'
  },
  draws: ['bolt'],
  Props: TempestProps,
}
