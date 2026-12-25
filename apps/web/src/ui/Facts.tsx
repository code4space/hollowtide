import { useState } from 'react'
import type { FactView } from '@hollowtide/contracts'
import { factIcon } from '../lib/art'
import './facts.css'

interface Props {
  facts: FactView[]
  size?: 'small' | 'normal'
}

function Fact({ icon, text }: FactView) {
  const [missing, setMissing] = useState(false)
  return (
    <li data-fact={icon}>
      {!missing && <img src={factIcon(icon)} alt="" className="icon" draggable={false} onError={() => setMissing(true)} />}
      <span>{text}</span>
    </li>
  )
}

// What an ability does, in short true pieces
export function Facts({ facts, size = 'normal' }: Props) {
  if (facts.length === 0) return null
  return (
    <ul className="facts" data-size={size}>
      {facts.map((fact) => <Fact key={`${fact.icon}-${fact.text}`} {...fact} />)}
    </ul>
  )
}
