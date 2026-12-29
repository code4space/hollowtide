import type { CSSProperties } from 'react'
import type { AxisId } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { Tooltip } from '../../../ui/Tooltip'
import { AXES, AXIS_IDS, PIPS, pipsOf, type Axes, type Side } from './axes'
import './shape.css'

const Name = ({ id }: { id: AxisId }) => (
  <Tooltip tap tip={AXES[id].text}>
    <button type="button" className="shape-name"><Icon src={AXES[id].icon} size={16} />{AXES[id].name}</button>
  </Tooltip>
)

const TURNS = { more: 'chevronUp', less: 'chevronDown' } as const

function Row({ id, value, before }: { id: AxisId; value: number; before?: number }) {
  const [now, then] = [pipsOf(value), before === undefined ? undefined : pipsOf(before)]
  const turn = then === undefined || then === now ? null : now > then ? 'more' : 'less'
  return (
    <li className="shape-row">
      <Name id={id} />
      <span className="shape-pips" aria-hidden>
        {Array.from({ length: PIPS }, (_, at) => <i key={at} data-on={at < now} data-was={turn === 'less' && at >= now && at < then!} data-new={turn === 'more' && at >= then! && at < now} />)}
      </span>
      <span className="shape-turn" data-turn={turn}>{turn && <Icon src={uiIcon(TURNS[turn])} size={16} />}</span>
      <span className="sr-only">{now} of {PIPS}{turn && `, ${turn} than before`}</span>
    </li>
  )
}

// One team, beside the best this crew could do
export const Shape = ({ axes, before, label }: { axes: Axes; before?: Axes; label: string }) => (
  <ul className="shape" aria-label={label} data-testid="shape">
    {AXIS_IDS.map((id) => <Row key={id} id={id} value={axes[id]} before={before?.[id]} />)}
  </ul>
)

const at = (value: number) => ({ '--at': pipsOf(value) / PIPS }) as CSSProperties

function Span({ id, left, right }: { id: AxisId; left: Side; right: Side }) {
  const [one, other] = [left.axes[id], right.axes[id]]
  const [from, to] = [pipsOf(Math.min(one, other)) / PIPS, pipsOf(Math.max(one, other)) / PIPS]
  return (
    <li className="shape-row">
      <Name id={id} />
      <span className="shape-line" aria-hidden>
        <i className="shape-span" style={{ '--from': from, '--to': to } as CSSProperties} />
        <i className="shape-mark" data-side="right" style={at(other)} />
        <i className="shape-mark" data-side="left" style={at(one)} />
      </span>
      <span className="sr-only">{left.name} {pipsOf(one)}, {right.name} {pipsOf(other)} of {PIPS}</span>
    </li>
  )
}

// Two shapes tell the sides apart, the colours only help
export const ShapePair = ({ left, right }: { left: Side; right: Side }) => (
  <figure className="shape-pair" data-testid="shape-pair">
    <figcaption>
      {[left, right].map(({ name }, side) => <span key={side}><i className="shape-mark" data-side={side ? 'right' : 'left'} aria-hidden />{name}</span>)}
    </figcaption>
    <ul className="shape">{AXIS_IDS.map((id) => <Span key={id} id={id} left={left} right={right} />)}</ul>
    <p className="shape-scale" aria-hidden><span>Little</span><span>As good as your crew can</span></p>
  </figure>
)
