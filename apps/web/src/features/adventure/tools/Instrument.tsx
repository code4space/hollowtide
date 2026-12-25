import { useState } from 'react'
import type { ExpeditionView, IslandView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts } from '../../../input/shortcuts'
import { KeyHint } from '../../../ui/KeyCap'
import { landIdOf, type LandId } from '../lands'
import { Dial, type DialKind } from './Dials'
import './tools.css'

const DIALS: Record<LandId, DialKind> = { drybell: 'bell', lanternmire: 'lamps', kiln: 'heat', vane: 'wind', stillwater: 'seals' }

// What the server sends decides, on new islands too
function dialFor(islandId: string, expedition: ExpeditionView | null): DialKind {
  if (expedition?.wind) return 'wind'
  if (expedition?.gauge) return expedition.gauge.max <= 4 ? 'seals' : 'heat'
  return DIALS[landIdOf(islandId)]
}

export function Instrument({ island, expedition }: { island: IslandView; expedition: ExpeditionView | null }) {
  const [open, setOpen] = useState(false)
  const rule = island.travelRule
  const gauge = expedition?.gauge
  const toggle = () => {
    audio.play('page')
    setOpen(!open)
  }
  useShortcuts({ r: { run: toggle, label: 'Show the rule of this island' } }, { title: 'Island', active: rule !== null })

  return (
    <section className="instrument" aria-label="Travel rule" data-testid="travel-rule">
      <div className="pixel night instrument-plate" data-danger={gauge?.danger} data-testid={gauge ? 'gauge' : undefined}>
        <Dial kind={dialFor(island.id, expedition)} island={island} expedition={expedition} />
        {rule && (
          <button type="button" className="instrument-more" aria-expanded={open} onClick={toggle}>
            <span>{rule.name}</span>
            <KeyHint name="r" />
          </button>
        )}
      </div>
      {rule && (
        <p className="pixel instrument-note" hidden={!open}>
          <strong>{rule.name}</strong> {rule.text}
        </p>
      )}
    </section>
  )
}
