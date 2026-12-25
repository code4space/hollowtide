import type { CSSProperties } from 'react'
import { sheetOf } from '../lib/art'
import './sprite.css'

export type SpritePose = 'idle' | 'windup' | 'strike' | 'cast' | 'hurt'

interface Props {
  sprite: string
  view: 'front' | 'back'
  pose?: SpritePose
  className?: string
}

// Frames come from art/kit/render.ts
export function CreatureSprite({ sprite, view, pose = 'idle', className = '' }: Props) {
  const style = { '--sheet': `url(${sheetOf(sprite)})` } as CSSProperties
  return <span className={`creature-sprite ${className}`} data-view={view} data-pose={pose} style={style} aria-hidden />
}
