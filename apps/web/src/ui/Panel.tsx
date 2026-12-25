import { createElement, type HTMLAttributes } from 'react'

export type Material = 'paper' | 'night' | 'timber' | 'brass' | 'slot'

const CLASSES: Record<Material, string> = { paper: 'pixel panel', night: 'pixel night panel', timber: 'timber panel', brass: 'brass panel', slot: 'slot panel' }

interface Props extends HTMLAttributes<HTMLElement> {
  material?: Material
  as?: 'div' | 'section' | 'article' | 'aside' | 'li'
}

export const Panel = ({ material = 'paper', as = 'div', className = '', ...rest }: Props) =>
  createElement(as, { ...rest, className: `${CLASSES[material]} ${className}` })
