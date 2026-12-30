import { SCENE_SHEETS, type InkName, type RGB, type SceneData, type SceneFile } from '../../hub/scene/data'
import { readIndices } from '../../hub/scene/png'

const toBytes = (hex: string) => Uint8Array.from({ length: hex.length / 2 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16))
const toRgb = (hex: string) => [...toBytes(hex.slice(1))] as unknown as RGB

async function fetchOk(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response
}

// Any folder a build.ts under art/scenes has written
export async function readScene(root: string): Promise<SceneData> {
  const [file, ...sheets] = await Promise.all([
    fetchOk(`${root}/scene.json`).then((response) => response.json() as Promise<SceneFile>),
    ...SCENE_SHEETS.map(async (name) => [name, await readIndices(await (await fetchOk(`${root}/${name}.png`)).arrayBuffer())] as const),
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
export function loadCove(): Promise<SceneData> {
  loading ??= readScene('/scenes/cove').catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}
