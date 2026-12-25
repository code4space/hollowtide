import { useState } from 'react'
import type { Element } from '@hollowtide/contracts'
import { iconOf, portraitOf } from '../lib/art'

interface Props {
  sprite: string
  name: string
  element: Element
  size?: 'icon' | 'portrait'
  alt?: string
}

export function CreatureImage({ sprite, name, element, size = 'icon', alt = name }: Props) {
  const src = size === 'icon' ? iconOf(sprite) : portraitOf(sprite)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (failedSrc === src) {
    return (
      <span className="creature-fallback" data-element={element} role="img" aria-label={alt || name}>
        {element.charAt(0).toUpperCase()}
      </span>
    )
  }
  return <img className="creature-img" src={src} alt={alt} onError={() => setFailedSrc(src)} />
}
