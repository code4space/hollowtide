import type { CSSProperties, ReactNode } from 'react'
import type { ExpeditionView, IslandView } from '@hollowtide/contracts'
import { Drawn } from '../Drawn'
import { stepsTo } from '../nodes'

interface Props { island: IslandView; expedition: ExpeditionView | null }
export type DialKind = 'bell' | 'lamps' | 'heat' | 'wind' | 'seals'
const count = (number: number, one: string) => `${number} ${one}${number === 1 ? '' : 's'}`

function BellDial({ island, expedition }: Props) {
  const away = expedition?.nodeId ? stepsTo(island.nodes, expedition.nodeId, 'warden') : null
  return (
    <>
      <Drawn name="tool-bell" frames={4} className="tool-bell" style={{ '--ring': `${1 + (away ?? 6) * 0.5}s` } as CSSProperties} />
      <p>{away === null ? 'The bell rings, far off' : away ? `The bell, ${count(away, 'place')} away` : 'Right under the bell'}</p>
    </>
  )
}

function LampDial({ island }: Props) {
  const lamps = island.nodes.filter(({ kind }) => kind === 'lamp')
  const fogged = island.nodes.filter(({ kind }) => kind === 'unknown').length
  return (
    <>
      <span className="tool-row">
        {lamps.map(({ id, cleared }) => <Drawn key={id} name={cleared ? 'tool-lamp-on' : 'tool-lamp-off'} />)}
        {!lamps.length && <Drawn name="tool-lamp-off" />}
      </span>
      <p>{fogged ? `${count(fogged, 'place')} in the fog` : 'The fog has lifted'}</p>
    </>
  )
}

function HeatDial({ expedition }: Props) {
  const gauge = expedition?.gauge
  return (
    <>
      <span className="tool-heat">
        <Drawn name="tool-heat" />
        <span className="tool-mercury" style={{ '--share': gauge ? gauge.value / gauge.max : 0 } as CSSProperties} />
      </span>
      {gauge ? <p data-danger={gauge.danger}><strong className="hud-number">{gauge.label} {gauge.value} / {gauge.max}</strong>{gauge.text}</p> : <p>Cool so far</p>}
    </>
  )
}

function WindDial({ expedition }: Props) {
  const wind = expedition?.wind ?? null
  return (
    <>
      <Drawn name="tool-wind" frames={5} className="tool-wind" style={{ '--turn': wind === 'east' ? 4 : 0 } as CSSProperties} />
      {wind ? <p data-testid="wind"><strong className="hud-number">{wind} wind</strong>Bridges with a {wind} flag hold</p> : <p>The wind picks the bridges</p>}
    </>
  )
}

function SealDial({ island, expedition }: Props) {
  const gauge = expedition?.gauge
  const total = gauge?.max ?? 3
  const broken = gauge?.value ?? island.nodes.filter(({ kind, cleared }) => kind === 'seal' && cleared).length
  return (
    <>
      <span className="tool-row">
        {Array.from({ length: total }, (_, i) => <Drawn key={i} name={i < broken ? 'tool-drop-on' : 'tool-drop-off'} />)}
      </span>
      <p><strong className="hud-number">{gauge?.label ?? 'Seals'} {Math.min(broken, total)} / {total}</strong>{gauge?.text}</p>
    </>
  )
}

const DIALS: Record<DialKind, (props: Props) => ReactNode> = { bell: BellDial, lamps: LampDial, heat: HeatDial, wind: WindDial, seals: SealDial }

export function Dial({ kind, ...props }: Props & { kind: DialKind }) {
  const Face = DIALS[kind]
  return <Face {...props} />
}
