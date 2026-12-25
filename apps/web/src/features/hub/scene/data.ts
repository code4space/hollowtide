import { readIndices, type Indices } from './png'

export type Spot = readonly [number, number]
export type RGB = readonly [number, number, number]

export interface SpriteInfo { sheet: string; at: readonly [x: number, y: number, width: number, height: number]; foot: Spot; marks?: Record<string, Spot[]> }
export type InkName = 'sky' | 'sea' | 'orb' | 'smoke' | 'foam' | 'pane' | 'cloth' | 'one'
export interface SceneFile {
  hours: string[]
  air: { light: RGB; ambient: RGB }[]
  inks: Record<InkName, string[]>[]
  sprites: Record<string, SpriteInfo>
  palettes: Record<string, string[]>
}
export interface SceneData {
  air: SceneFile['air']
  inks: Record<InkName, RGB[]>[]
  sprites: SceneFile['sprites']
  sheets: Record<string, Indices & { palettes: Uint8Array[] }>
}

const ROOT = '/scenes/home'
export const SCENE_SHEETS = ['far', 'town', 'ground', 'camp', 'ferry', 'near']

const toBytes = (hex: string) => Uint8Array.from({ length: hex.length / 2 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16))
const toRgb = (hex: string) => [...toBytes(hex.slice(1))] as unknown as RGB

async function fetchOk(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response
}

async function read(): Promise<SceneData> {
  const [file, ...sheets] = await Promise.all([
    fetchOk(`${ROOT}/scene.json`).then((response) => response.json() as Promise<SceneFile>),
    ...SCENE_SHEETS.map(async (name) => [name, await readIndices(await (await fetchOk(`${ROOT}/${name}.png`)).arrayBuffer())] as const),
  ])
  return {
    air: file.air,
    inks: file.inks.map((inks) => Object.fromEntries(Object.entries(inks).map(([name, ramp]) => [name, ramp.map(toRgb)])) as Record<InkName, RGB[]>),
    sprites: file.sprites,
    sheets: Object.fromEntries(sheets.map(([name, indices]) => [name, { ...indices, palettes: file.palettes[name]!.map(toBytes) }])),
  }
}

let loading: Promise<SceneData> | null = null

// One download for the whole visit, tried again after a failure
export function loadScene(): Promise<SceneData> {
  loading ??= read().catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}
