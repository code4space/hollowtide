import type { BattleView } from '@hollowtide/contracts'
import { isRaised } from '../figure'
import type { Giant, Look, Point, Pose, SheetBook, SleeperShow } from '../types'
import { BODY } from './body'
import { breathOf, bubbled, follows, heldFriend } from './breath'
import { FurnaceProps } from './FurnaceProps'
import { SCENE } from './scene'
import SHEETS from './sheets.json'

const steps = (name: string, count: number) => Array.from({ length: count }, (_, i) => `${name}${i}`)
const loop = (name: string, count: number, ms: number): Pose => ({ steps: steps(name, count), ms })
const hold = (name: string): Pose => ({ steps: [name], ms: 400, once: true })

// Faster as there is less room left for it
const PANT = [420, 300, 170]
const BREATHS = Object.fromEntries([1, 2, 3].flatMap((size) => ['r', 'y', 'n'].map((heat) => [`in${size}${heat}`, loop(`in${size}${heat}`, 2, PANT[size - 1]!)])))

function restOf({ battle, unit, asleep }: Look): string {
  if (asleep) return 'sleep'
  if (unit.hp <= 0) return 'hurt'
  if (unit.broken || unit.status?.kind === 'sleep') return 'daze'
  const breath = breathOf(battle, unit)
  return breath ? `in${breath.size}${breath.heat}` : 'idle'
}

const body: Giant = {
  kind: 'giant',
  sheet: ({ asleep, phase }) => (asleep ? 'end' : BODY[phase]),
  poses: {
    idle: loop('idle', 8, 200), rear: hold('rear'), lunge: hold('lunge'), swell: hold('swell'), burst: hold('burst'), puff: hold('puff'), blow: hold('blow'), hurt: hold('hurt'),
    ...BREATHS, peak: hold('peak'), storm: loop('storm', 2, 90), roar: loop('roar', 2, 110),
    taut: hold('taut'), gone: loop('gone', 2, 200), flop: hold('flop'), daze: loop('daze', 4, 320),
    asleep: hold('seam0'), stirs: { steps: ['seam0', 'seam1', 'seam0', 'seam1'], ms: 220, once: true }, yawns: { steps: ['seam1', 'seam2'], ms: 120, once: true },
    // It has forgotten itself, and takes it all back in
    forgets: { steps: ['roar0', 'roar1', 'roar0', 'roar1', 'roar0', 'swell', 'swell', 'idle0'], ms: 170, once: true },
    settle: { steps: steps('settle', 5), ms: 430, once: true }, sleep: loop('sleep', 4, 640),
  },
  rest: restOf,
  at: () => [0, 0],
  box: [-86, -146, 172, 146],
  foot: { picture: (phase) => `basin${phase}`, at: [-160, -14], w: 320, h: 44 },
  eyes: {
    // Wide awake while it holds its breath
    slit: ({ unit }) => (isRaised(unit) ? [4, 4] : [7, 5]), roam: 6, color: '#160a1c',
    isLit: (r, g) => g > 120 && g - r > 38,
  },
}

// Glass has to be on the screen all the way round
function insideOf({ units }: BattleView, friend: string, wide: boolean): Point {
  const team = units.filter(({ side }) => side === 0)
  const place = team.findIndex(({ id }) => id === friend)
  if (wide) return [place ? 0 : 38, -4]
  return [place === 0 ? 18 : place === team.length - 1 ? -24 : 0, 0]
}

const bubble: Giant = {
  kind: 'giant',
  sheet: () => 'bubble',
  poses: {
    idle: loop('idle', 6, 180), rise: { steps: steps('grow', 4), ms: 110, once: true }, cool: loop('cool', 4, 260), clench: hold('clench'), snap: { steps: ['snap', ...steps('ice', 3), 'none'], ms: 90, once: true },
    hurt: hold('hurt'), hurtcold: hold('hurtcold'), down: { steps: [...steps('burst', 3), 'none'], ms: 90, once: true }, none: hold('none'),
  },
  rest: ({ battle, unit }) => (unit.hp <= 0 ? (heldFriend(battle) ? 'down' : 'none') : unit.broken ? (isRaised(unit) ? 'hurtcold' : 'hurt') : isRaised(unit) ? 'cool' : 'idle'),
  at: ({ battle, wide }) => { const friend = bubbled(battle); return friend ? { around: friend, by: insideOf(battle, friend, wide) } : [-26, -40] },
  box: [-62, -150, 124, 132],
  visits: { comes: { poses: ['rise', 'blow'], ms: 520, sound: 'furnaceCloses' }, falls: { poses: ['down'], ms: 420, sound: 'furnaceShatters', shake: 'small' } },
}

export const FUGURNACE: SleeperShow = {
  id: 'fugurnace',
  track: 'fugurnace',
  sheets: SHEETS as unknown as SheetBook,
  figures: [body, bubble],
  stands: { wide: { share: 0.69, lift: 32 }, narrow: { share: 0.5, sink: 34, face: 128 } },
  scene: SCENE,
  moves: {
    glassSpit: { poses: ['rear', 'lunge', 'lunge'], ms: [320, 260], sounds: { strike: 'furnaceSpits' } },
    flare: { poses: ['swell', 'burst', 'burst'], ms: [400, 320], sounds: { strike: 'furnaceDamper' } },
    blowBubble: { poses: ['puff', 'blow', 'blow'], ms: [440, 640], sounds: { strike: 'furnaceBlows' } },
    coolOff: { poses: ['cool', 'clench', 'snap'], ms: [320, 320], sounds: { ready: 'furnaceCools', strike: 'furnaceSnaps' } },
    glassStorm: { poses: ['peak', 'storm', 'storm'], ms: [900, 760], sounds: { ready: 'furnaceHolds', strike: 'furnaceStorm' } },
  },
  tells: {
    glassStorm: { picture: 'breath', sound: 'furnaceInhales' },
    coolOff: { picture: 'bubble', sound: 'furnaceCools', answered: 'furnaceShatters' },
  },
  moments: {
    entrance: [
      { poses: ['asleep'], ms: 900, cry: 'sleepy' },
      { poses: ['stirs'], ms: 900, sound: 'furnaceStirs', shake: 'small', zoom: 1.4 },
      { poses: ['yawns'], ms: 620, sound: 'furnaceYawns', shake: 'small' },
      { poses: ['burst'], ms: 460, sound: 'furnaceBreaks', shake: 'big' },
      { poses: ['forgets'], ms: 1900, sound: 'furnaceRoar', shake: 'big', card: true },
    ],
    greeting: [{ poses: ['yawns'], ms: 320 }, { poses: ['forgets'], ms: 1450, sound: 'furnaceRoar', shake: 'big', card: true }],
    phases: {
      2: [{ poses: ['peak'], ms: 820, sound: 'furnaceHolds', shake: 'small', zoom: 1.2 }, { poses: ['roar'], ms: 1900, sound: 'furnaceHatOff', shake: 'big' }],
      3: [{ poses: ['taut'], ms: 820, sound: 'furnaceHolds', shake: 'small', zoom: 1.2 }, { poses: ['roar'], ms: 1900, sound: 'furnaceBoils', shake: 'big' }],
    },
    answered: {
      glassStorm: [
        { poses: ['taut'], ms: 460, sound: 'furnaceTaut', zoom: 1.3 },
        { poses: ['gone'], ms: 1700, sound: 'furnacePop', shake: 'big' },
        { poses: ['flop'], ms: 760, sound: 'furnaceThump', shake: 'big' },
      ],
    },
    end: [{ poses: ['settle'], ms: 2500, sound: 'furnaceBreathesOut' }, { poses: ['sleep'], ms: 2200, cry: 'sleepy', zoom: 1.12 }],
    gloats: { poses: ['roar'], ms: 900, sound: 'furnaceRoar' },
  },
  draws: ['bubble'],
  holds: (battle) => {
    const friend = heldFriend(battle)
    const glass = battle.units.find(({ side, boss, hp }) => side === 1 && !boss && hp > 0)
    return friend && glass ? { unit: friend.id, by: glass.id, spot: 'seat' } : null
  },
  follows,
  Props: FurnaceProps,
}
