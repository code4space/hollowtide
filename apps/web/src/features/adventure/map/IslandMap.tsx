import { useCallback, useMemo, useRef, type CSSProperties } from 'react'
import type { ExpeditionView, IslandView } from '@hollowtide/contracts'
import { drawnFile } from '../art'
import { Drawn } from '../Drawn'
import { landIdOf } from '../lands'
import { islandSpan } from './camera'
import { trailsOf, WORLD } from './geometry'
import { Life } from './Life'
import { Party } from './Party'
import { FERRY, standAt, wayBetween } from './pier'
import { Places } from './Places'
import { Trails } from './Trails'
import { useCamera } from './useCamera'
import './map.css'

interface Props {
  island: IslandView
  expedition: ExpeditionView | null
  selectedId: string | null
  revealed: string[]
  // Where the party stands or walks to
  partyAt: string | null
  onSelect: (id: string) => void
}

export function IslandMap({ island, expedition, selectedId, revealed, partyAt, onSelect }: Props) {
  const land = landIdOf(island.id)
  const frame = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const aboard = partyAt === FERRY
  const trails = useMemo(() => trailsOf(island.nodes), [island.nodes])
  const span = useMemo(() => islandSpan(island.nodes, aboard), [island.nodes, aboard])
  const pathFrom = useCallback((from: string) => (partyAt ? wayBetween(island.nodes, from, partyAt) : null), [island.nodes, partyAt])
  const party = standAt(island.nodes, partyAt)
  useCamera(frame, world, standAt(island.nodes, selectedId) ?? { x: WORLD.width / 2, y: WORLD.height / 2 }, span)

  return (
    <section className="island-map" data-island={land} aria-label={`Map of ${island.name}`}>
      <div className="map-frame" ref={frame} tabIndex={-1}>
        <div className="map-world" ref={world} style={{ '--w': WORLD.width, '--h': WORLD.height } as CSSProperties}>
          <span className="map-sea" style={{ backgroundImage: `url(${drawnFile(`sea-${land}`)})` }} aria-hidden />
          <Drawn name={`ground-${land}`} x={0} y={0} />
          <Trails trails={trails} expedition={expedition} />
          <Places islandId={island.id} nodes={island.nodes} expedition={expedition} selectedId={selectedId} revealed={revealed} onSelect={onSelect} />
          {party && expedition && partyAt && <Party key={expedition.id} team={expedition.team} nodeId={partyAt} spot={party} pathFrom={pathFrom} />}
          <Life island={land} wind={expedition?.wind ?? null} />
        </div>
      </div>
    </section>
  )
}
