import type { BattleView } from '@hollowtide/contracts'
import type { Giant, Lights, Look, Point, SleeperShow } from '../types'

// Two at a time, one on each side, from the lowest pair up
const SIDES = 2
const PAIRS = 3
// The upper pair is gone in the last phase. The first here burns on, in plain sight
const LEFT_OVER = ['lamp2', 'lamp0', 'lamp1', 'lamp3']
export const GOES_ON = 290
export const GOES_OUT = 480

const spotsOf = (pairs: number) => Array.from({ length: pairs * SIDES }, (_, i) => `lamp${i}`)
export const pairsLit = ({ boss }: Pick<BattleView, 'boss'>) => Math.round(boss?.gauge?.value ?? 0)

// What burns once a pose is complete
export function litIn({ battle }: Pick<Look, 'battle'>, pose: string): readonly string[] {
  if (pose === 'under' || pose === 'sinks') return []
  if (pose === 'lights' || pose === 'rise' || pose === 'greets') return spotsOf(PAIRS)
  if (pose === 'settle' || pose === 'sleep') return LEFT_OVER
  return spotsOf(pairsLit(battle))
}

export const LIGHTS: Lights = {
  lit: (look, pose, ms) => {
    const all = litIn(look, pose)
    if (pose === 'lights') return all.slice(0, Math.floor(ms / GOES_ON))
    // Asleep before the last
    return pose === 'sleep' ? all.slice(0, Math.max(1, all.length - Math.floor(ms / GOES_OUT))) : all
  },
  radius: 13,
  reach: 36,
  isGlass: (r, g, b) => { const light = r * 0.3 + g * 0.59 + b * 0.11; return light > 38 && light < 142 && b - r > 18 && g > r * 0.7 },
  colors: ['#fffdf0', '#fff0b4', '#ffd878', '#ffb648'],
}

export interface Lantern { spot: string; x: number; y: number }
interface Hanging { look: Look; pose: string; step: number; home: { x: number; feet: number; scale: number } }
export const giantOf = ({ figures }: SleeperShow) => figures[0] as Giant
// Where they hang on the stage, whether they burn or not
export function lanternsOf(show: SleeperShow, { look, pose, step, home }: Hanging) {
  const giant = giantOf(show)
  const { centerX, baseline, frames } = show.sheets[giant.sheet(look)]!
  const spots: Record<string, Point> = frames[giant.poses[pose]!.steps[step]!] ?? {}
  const at = ([x, y]: Point) => ({ x: Math.round(home.x + (x - centerX) * home.scale), y: Math.round(home.feet + (y - baseline) * home.scale) })
  return {
    pose,
    lit: litIn(look, pose),
    lanterns: Object.entries(spots).filter(([spot]) => spot.startsWith('lamp')).map(([spot, point]): Lantern => ({ spot, ...at(point) })),
    eyes: Object.entries(spots).filter(([spot]) => spot.startsWith('eye')).map(([, point]) => at(point)),
  }
}
