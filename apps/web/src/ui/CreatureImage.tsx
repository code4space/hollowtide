import { useState, type CSSProperties } from 'react'
import type { AffinityRank, Element, Look, NatureId } from '@hollowtide/contracts'
import { iconOf, portraitOf } from '../lib/art'
import { temperOf } from '../life/temper'
import './sprite.css'

interface Props {
  sprite: string
  name: string
  element: Element
  size?: 'icon' | 'portrait'
  alt?: string
  look?: Look | null
  // Breathes in its own time, for pictures of friends
  alive?: { seed: string; nature: NatureId | null; rank?: AffinityRank }
}

const LIVELY_FROM = 0.62

function breathOf(form: string, { seed, nature }: NonNullable<Props['alive']>) {
  const { energy, tempo, seed: number } = temperOf({ form, seed, nature })
  const length = 4.6 - energy * 2.4
  return { lively: energy > LIVELY_FROM, style: { '--breath-length': `${(length / tempo).toFixed(2)}s`, '--breath-start': `${-((number % 1000) / 1000) * length}s` } as CSSProperties }
}

export function CreatureImage({ sprite, name, element, size = 'icon', alt = name, look, alive }: Props) {
  const plain = size === 'icon' ? iconOf(sprite) : portraitOf(sprite)
  const dressed = (part: 'skin' | 'wear') => plain.replace(/\/([^/]+)$/, `/${part}/$1`)
  const [missing, setMissing] = useState<readonly string[]>([])
  const has = (src: string) => !missing.includes(src)
  const body = look?.skin && has(dressed('skin')) ? dressed('skin') : plain
  const worn = look?.accessory && has(dressed('wear')) ? dressed('wear') : null
  const breath = alive && breathOf(sprite, alive)

  if (!has(plain)) {
    return (
      <span className="creature-fallback" data-element={element} role="img" aria-label={alt || name}>
        {element.charAt(0).toUpperCase()}
      </span>
    )
  }
  const src = worn ?? body
  // What it wears lies over the body behind it
  const behind = [...new Set([body, plain])].map((file) => `url(${file}) center / contain no-repeat`)
  const style = { ...breath?.style, ...(worn && { background: behind.join() }) }
  return <img className="creature-img" src={src} alt={alt} style={style} data-alive={Boolean(alive)} data-lively={breath?.lively} onError={() => setMissing((all) => [...all, src])} />
}
