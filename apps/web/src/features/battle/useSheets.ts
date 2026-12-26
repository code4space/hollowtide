import { useEffect, useState } from 'react'
import { sheetOf } from '../../lib/art'

export interface Sheets {
  ready: boolean
  failed: string[]
}

// never stall a fight on art
const PATIENCE = 2500

export function useSheets(sprites: string[]): Sheets {
  const key = [...new Set(sprites)].sort().join()
  const [loaded, setLoaded] = useState({ key: '', failed: [] as string[] })

  useEffect(() => {
    if (!key) return
    let live = true
    const failed: string[] = []
    const done = () => {
      if (live) setLoaded({ key, failed: [...failed] })
    }
    const timer = setTimeout(done, PATIENCE)
    const loads = key.split(',').map((sprite) => {
      const image = new Image()
      image.src = sprite.startsWith('/') ? sprite : sheetOf(sprite)
      return image.decode?.().catch(() => failed.push(sprite))
    })
    void Promise.all(loads).then(done)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [key])

  return { ready: loaded.key === key, failed: loaded.failed }
}
