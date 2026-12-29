import { readScene } from '../../cove/scene/data'
import type { SceneData } from '../../hub/scene/data'

let loading: Promise<SceneData> | null = null

// One download for the whole visit, tried again after a failure
export function loadMill(): Promise<SceneData> {
  loading ??= readScene('/scenes/mill').catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}
