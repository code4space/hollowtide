import type { RGB, SceneData } from './data'

// Order of the moods in scene.json
const [NIGHT, DAWN, DAY, DUSK] = [0, 1, 2, 3]
const TURNS: readonly (readonly [hour: number, mood: number])[] = [
  [0, NIGHT], [4.8, NIGHT], [6.2, DAWN], [7.2, DAWN], [9, DAY], [16.6, DAY], [18.6, DUSK], [19.6, DUSK], [21.4, NIGHT], [24, NIGHT],
]

export interface Blend { from: number; to: number; share: number }

export function blendAt(hour: number): Blend {
  const next = TURNS.findIndex(([at]) => at > hour)
  const [[start, from], [end, to]] = next < 0 ? [TURNS.at(-1)!, TURNS.at(-1)!] : [TURNS[next - 1]!, TURNS[next]!]
  return { from, to, share: from === to ? 0 : (hour - start) / (end - start) }
}

const lerp = (a: number, b: number, share: number) => a + (b - a) * share
const between = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)))

// 0 by day, 1 once every lamp burns
export const lampsAt = (hour: number) => (hour < 12 ? 1 - between(hour, 6.6, 8) : between(hour, 17.4, 18.8))
export const nightAt = (hour: number) => (hour < 12 ? 1 - between(hour, 4.8, 6) : between(hour, 19.8, 21.2))

export interface Light {
  hour: number
  lamps: number
  night: number
  light: RGB
  ambient: RGB
  ink: Record<keyof SceneData['inks'][number], RGB[]>
  palette: (sheet: string) => Uint8Array
}

const mixRgb = (a: RGB, b: RGB, share: number, round = true): RGB => {
  const mixed = [lerp(a[0], b[0], share), lerp(a[1], b[1], share), lerp(a[2], b[2], share)] as const
  return round ? [Math.round(mixed[0]), Math.round(mixed[1]), Math.round(mixed[2])] : mixed
}

export function lightAt(data: SceneData, hour: number): Light {
  const { from, to, share } = blendAt(hour)
  const [a, b] = [data.inks[from]!, data.inks[to]!]
  return {
    hour, lamps: lampsAt(hour), night: nightAt(hour),
    light: mixRgb(data.air[from]!.light, data.air[to]!.light, share, false),
    ambient: mixRgb(data.air[from]!.ambient, data.air[to]!.ambient, share),
    ink: Object.fromEntries(Object.entries(a).map(([name, ramp]) => [name, ramp.map((color, i) => mixRgb(color, b[name as keyof typeof b][i]!, share))])) as Light['ink'],
    palette: (sheet) => {
      const { palettes } = data.sheets[sheet]!
      return palettes[from]!.map((value, i) => Math.round(lerp(value, palettes[to]![i]!, share)))
    },
  }
}

export const css = ([r, g, b]: RGB, alpha = 1) => (alpha === 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`)

export const hourNow = (now = new Date()) => now.getHours() + now.getMinutes() / 60
