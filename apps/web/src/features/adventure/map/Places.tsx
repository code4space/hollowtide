import type { CSSProperties } from 'react'
import type { ExpeditionView, IslandNodeView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { weatherIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { at, sizeOf } from '../art'
import { Drawn } from '../Drawn'
import { KIND_NAMES, STATE_TEXT, stateOf, type NodeState } from '../nodes'
import { place, WORLD } from './geometry'
import { landmarkOf } from './landmarks'
import { Token } from './Token'

const spoken = (node: IslandNodeView, state: NodeState) => [
  node.name, KIND_NAMES[node.kind], node.level && `level ${node.level}`, STATE_TEXT[state], node.cleared && state !== 'cleared' && 'cleared before', node.weather?.name,
].filter(Boolean).join(', ')

// Ground that belongs to a place without a picture
const BARE: [number, number] = [26, 20]
const FOOT = 3

interface PlaceProps {
  islandId: string
  node: IslandNodeView
  state: NodeState
  chosen: boolean
  revealed: boolean
  onSelect: () => void
}

function Place({ islandId, node, state, chosen, revealed, onSelect }: PlaceProps) {
  const { x, y } = place(node)
  const name = landmarkOf(islandId, node)
  const [width, height] = name ? sizeOf(name) : BARE
  const { weather } = node
  const foggy = node.kind === 'unknown'
  return (
    <li className="place" style={{ ...at(x, y), '--depth': y + WORLD.height } as CSSProperties} data-state={state} data-chosen={chosen} data-revealed={revealed}>
      {chosen && <Drawn name="chosen" x={-31} y={-10} className="place-ring" />}
      {state === 'open' && <Drawn name="beckon" frames={4} x={-24} y={-6} className="place-beckon" />}
      {state === 'here' && <Drawn name="here" x={-28} y={-7} className="place-here" />}
      <button
        type="button"
        className="node"
        style={{ ...at(-width / 2, -height - FOOT), '--w': width, '--h': height } as CSSProperties}
        data-kind={node.kind}
        data-state={state}
        data-cleared={node.cleared}
        aria-pressed={chosen}
        aria-label={spoken(node, state)}
        onClick={() => {
          audio.play('click')
          onSelect()
        }}
        data-testid={`node-${node.id}`}
      >
        {name && <Drawn name={name} className="landmark" />}
        {state !== 'here' && <Token kind={node.kind} state={state} className="place-token" />}
      </button>
      {(foggy || revealed) && (
        <span className="fogbank" data-parting={!foggy} aria-hidden>
          <Drawn name="fog-a" x={-46} y={-36} />
          <Drawn name="fog-b" x={-22} y={-30} />
        </span>
      )}
      {weather && <Drawn name={`weather-${weather.id}`} frames={4} x={-26} y={-55} className="place-weather" />}
      <span className="place-label" aria-hidden>
        {weather && <Icon src={weatherIcon(weather.id)} size={16} />}
        {node.name}
      </span>
    </li>
  )
}

interface Props {
  islandId: string
  nodes: IslandNodeView[]
  expedition: ExpeditionView | null
  selectedId: string | null
  revealed: string[]
  onSelect: (id: string) => void
}

export const Places = ({ islandId, nodes, expedition, selectedId, revealed, onSelect }: Props) => (
  <ul className="places" data-travelling={expedition !== null}>
    {nodes.map((node) => (
      <Place
        key={node.id}
        islandId={islandId}
        node={node}
        state={stateOf(node, expedition)}
        chosen={selectedId === node.id}
        revealed={revealed.includes(node.id)}
        onSelect={() => onSelect(node.id)}
      />
    ))}
  </ul>
)
