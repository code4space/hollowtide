import type { FactView } from '@hollowtide/contracts'
import { factIcon } from '../lib/art'
import './facts.css'

interface Props {
  facts: readonly FactView[]
  // Small sits in cards and lines, normal in sheets
  size?: 'small' | 'normal'
  // A line runs on like words
  layout?: 'list' | 'line'
  // Leaves out what a named effect means
  brief?: boolean
  // Shows this many, then a count
  limit?: number
  label?: string
  className?: string
}

// "Marked, target, 2 turns: Takes 25% more" is a name, its reach and a note
export function partsOf(text: string) {
  const colon = text.lastIndexOf(': ')
  const named = colon > 0 && text.slice(0, colon).includes(',')
  const line = named ? text.slice(0, colon) : text
  const comma = line.indexOf(', ')
  return { head: comma < 0 ? line : line.slice(0, comma), reach: comma < 0 ? '' : line.slice(comma), note: named ? text.slice(colon) : '' }
}

function Fact({ fact: { icon, text }, brief }: { fact: FactView; brief: boolean }) {
  const { head, reach, note } = partsOf(text)
  return (
    <li className="fact" data-icon={icon} title={brief && note ? text : undefined}>
      <span className="fact-mark"><img src={factIcon(icon)} alt="" width={16} height={16} draggable={false} /></span>
      <span className="fact-text"><b>{head}</b>{reach}{!brief && note && <span className="fact-note">{note}</span>}</span>
    </li>
  )
}

// What an ability does, straight from its rules
export function Facts({ facts, size = 'normal', layout = 'list', brief = false, limit = facts.length, label = 'What it does', className = '' }: Props) {
  if (!facts.length) return null
  // A count of one would take the same room
  const shown = facts.length > limit ? facts.slice(0, limit - 1) : facts
  const rest = facts.slice(shown.length)
  return (
    <ul className={`facts ${className}`} data-size={size} data-layout={layout} aria-label={label}>
      {shown.map((fact, index) => <Fact key={index} fact={fact} brief={brief} />)}
      {rest.length > 0 && <li className="fact fact-rest" title={rest.map(({ text }) => text).join('\n')}>+{rest.length} more</li>}
    </ul>
  )
}
