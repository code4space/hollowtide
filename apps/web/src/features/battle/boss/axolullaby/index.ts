import { isRaised } from '../figure'
import type { Giant, Pose, SheetBook, SleeperShow } from '../types'
import { GOES_ON, GOES_OUT, LIGHTS, pairsLit } from './lamps'
import { LullProps } from './LullProps'
import { SCENE } from './scene'
import SHEETS from './sheets.json'

const steps = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i}`)
const loop = (name: string, count: number, ms: number): Pose => ({ steps: steps(name, count), ms })
const hold = (name: string): Pose => ({ steps: [name], ms: 400, once: true })
const film = (ms: number, ...names: string[]): Pose => ({ steps: names, ms, once: true })

const body: Giant = {
  kind: 'giant',
  sheet: ({ asleep, phase }) => (asleep ? 'end' : ({ 1: 'awake', 2: 'dream', 3: 'late' } as const)[phase]),
  poses: {
    idle: loop('idle', 8, 230), rear: hold('rear'), lunge: hold('lunge'), swell: hold('swell'), burst: hold('burst'), hurt: hold('hurt'), hush: hold('hush'), blow: hold('blow'),
    daze: loop('daze', 2, 700), sing: loop('sing', 2, 460), yawn: loop('yawn', 2, 700),
    under: loop('under', 2, 900), lights: loop('under', 2, 900), rise: film(180, 'under1', 'rise0', 'rise1', 'idle0'), greets: film(260, 'blink', 'idle0', 'blink', 'sing1', 'sing0', 'sing1'),
    drowse: film(230, 'swell', 'blink'), sinks: film(210, 'rise1', 'rise0', 'under0'), stands: film(210, 'under0', 'rise0', 'rise1', 'idle0', 'rear'),
    settle: film(430, ...steps('settle', 5)), sleep: loop('sleep', 4, 760),
  },
  rest: ({ unit, asleep }) => (asleep ? 'sleep' : unit.hp <= 0 ? 'hurt' : unit.broken || unit.status?.kind === 'sleep' ? 'daze' : isRaised(unit) ? 'yawn' : 'idle'),
  // Upright it needs more room, so it stands closer
  at: ({ phase, wide }) => (phase === 3 ? (wide ? [0, 16] : [6, 34]) : wide ? [0, 0] : [6, 0]),
  box: [-82, -122, 152, 116],
  eyes: {
    slit: ({ phase }) => (phase === 3 ? [8, 9] : [7, 9]), roam: 4, color: '#170c28', glint: '#ffffff',
    isLit: (r, g, b) => r > 215 && g > 180 && b < 205 && r - b > 50,
  },
  lights: LIGHTS,
}

export const AXOLULLABY: SleeperShow = {
  id: 'axolullaby',
  track: 'axolullaby',
  sheets: SHEETS as unknown as SheetBook,
  figures: [body, { kind: 'standin', at: ({ wide }) => (wide ? [-58, 20] : [-58, 34]) }],
  stands: { wide: { share: 0.69, lift: 40 }, narrow: { share: 0.5, sink: 12, face: 150, span: 282 } },
  scene: SCENE,
  moves: {
    softTail: { poses: ['rear', 'lunge', 'lunge'], ms: [380, 300], sounds: { ready: 'lullTailRises', strike: 'lullTailFalls' } },
    hushNow: { poses: ['hush', 'hush', 'hush'], ms: [420, 260], sounds: { ready: 'lullHush' } },
    growBack: { poses: ['swell', 'burst', 'burst'], ms: [380, 260], sounds: { ready: 'lullGrows' } },
    goodNight: { poses: ['yawn', 'yawn', 'blow'], ms: [800, 900], sounds: { ready: 'lullYawns', strike: 'lullGoodNight' } },
    sayItBack: { poses: ['idle', 'idle', 'idle'], ms: [260, 220], lead: ['idle', 'sing', 'idle'], sounds: { strike: 'lullSaysBack' } },
  },
  tells: { goodNight: { picture: 'lamp', sound: 'lullYawns', answered: 'lullLosesTune' } },
  moments: {
    entrance: [
      { poses: ['under'], ms: 700, sound: 'lullWater' },
      { poses: ['lights'], ms: GOES_ON * 7, sound: 'lullLamps', zoom: 1.1 },
      { poses: ['rise'], ms: 720, sound: 'lullRises', shake: 'small' },
      { poses: ['greets'], ms: 1540, sound: 'lullHum', card: true },
    ],
    greeting: [{ poses: ['rise'], ms: 500, sound: 'lullRises' }, { poses: ['greets'], ms: 1300, sound: 'lullHum', card: true }],
    phases: {
      2: [{ poses: ['drowse'], ms: 800, sound: 'lullDrowses', zoom: 1.2 }, { poses: ['sing'], ms: 1950, sound: 'lullDreams' }],
      3: [{ poses: ['sinks'], ms: 800, sound: 'lullSinks', shake: 'small' }, { poses: ['stands'], ms: 1950, sound: 'lullStandsUp', cry: 'grow', shake: 'big' }],
    },
    end: [{ poses: ['settle'], ms: 2300, sound: 'lullSettles', cry: 'sleepy' }, { poses: ['sleep'], ms: GOES_OUT * 5, sound: 'lullSleeps', zoom: 1.12 }],
    gloats: { poses: ['sing'], ms: 1100, sound: 'lullHum' },
  },
  draws: ['bubble', 'lamp'],
  hears: (before, after) => {
    const lit = pairsLit(after) - pairsLit(before)
    return lit ? [{ name: lit < 0 ? 'lullLampOut' : 'lullLampOn' }] : []
  },
  Props: LullProps,
}
