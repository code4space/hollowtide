import type { CSSProperties } from 'react'
import type { WeatherId } from '@hollowtide/contracts'
import './weather.css'

interface Props {
  id: WeatherId | null
  layer: 'back' | 'front'
  scale: number
  // Foot lines of both teams on the screen
  far: number
  near: number
}

const PARTS: Record<WeatherId, { back: string[]; front: string[] }> = {
  springTide: { back: ['rain-far', 'flood'], front: ['rain-near', 'surf'] },
  kilnHeat: { back: ['ember-far'], front: ['ember-near'] },
  thunderhead: { back: ['cloud', 'cloud-lit'], front: [] },
  overgrowth: { back: [], front: ['pollen', 'vine-nw', 'vine-ne', 'vine-sw', 'vine-se'] },
  longDusk: { back: ['stars', 'stars-late', 'eclipse'], front: [] },
}

// Only transforms and opacity move here
export function Weather({ id, layer, scale, far, near }: Props) {
  if (!id) return null
  const style = { '--s': `${scale}px`, '--far': `${far}px`, '--near': `${near}px` } as CSSProperties
  return (
    <div key={id} className="weather" data-layer={layer} data-weather={id} style={style} aria-hidden>
      {layer === 'back' && <i className="weather-grade" />}
      {PARTS[id][layer].map((part) => <i key={part} data-part={part} />)}
    </div>
  )
}
