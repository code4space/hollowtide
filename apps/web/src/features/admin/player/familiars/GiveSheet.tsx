import { useState } from 'react'
import type { CatalogueSpecies, FamiliarShape, PlayerSheet } from '@hollowtide/contracts/admin'
import { counted } from '../../../../lib/counted'
import { Button } from '../../../../ui/Button'
import { Modal } from '../../../../ui/Modal'
import { SegmentedControl } from '../../../../ui/SegmentedControl'
import { QueryState } from '../../../../ui/states'
import { useGetCatalogueQuery, useGiveFamiliarMutation } from '../../api/officeApi'
import { Stepper } from '../../parts/Controls'
import { DeedSheet } from '../../parts/DeedSheet'
import { Creature } from './Creature'
import { ShapeFields } from './ShapeFields'
import { SpeciesPicker } from './SpeciesPicker'

const MOST = 20
const FRESH: FamiliarShape = { level: 1, star: 1, ranks: { role: 1, element: 1, signature: 1 }, affinity: 0 }
type As = 'duplicate' | 'separate'
const EXPLAINED: Record<As, string> = {
  duplicate: 'As if it came from an encounter. The first of a kind joins the player, every further one makes the one they have stronger.',
  separate: 'Another of its kind with its own level, stars and ranks, even when the player has one already.',
}

export function GiveSheet({ sheet, onClose }: { sheet: PlayerSheet; onClose: () => void }) {
  const catalogue = useGetCatalogueQuery()
  const [give] = useGiveFamiliarMutation()
  const [species, setSpecies] = useState<CatalogueSpecies | null>(null)
  const [count, setCount] = useState(1)
  const [as, setAs] = useState<As>('duplicate')
  const [shape, setShape] = useState(FRESH)
  const [checking, setChecking] = useState(false)

  if (checking && species) {
    return (
      <DeedSheet
        title={`Give ${count} ${species.name} to ${sheet.username}`} action="Give" onClose={onClose}
        send={({ requestId, reason }) => give({ player: sheet.id, requestId, reason, speciesId: species.id, count, as, ...(as === 'separate' && { shape }) })}
      >
        <Creature familiar={species} />
        <p className="muted">{EXPLAINED[as]}</p>
        {as === 'separate' && <p>Level {shape.level}, {counted(shape.star, 'star')}, ranks {shape.ranks.role} / {shape.ranks.element} / {shape.ranks.signature}, bond {shape.affinity}</p>}
        <p><Button size="small" weight="quiet" onClick={() => setChecking(false)}>Choose something else</Button></p>
      </DeedSheet>
    )
  }
  return (
    <Modal title={`A Familiar for ${sheet.username}`} width="wide" onClose={onClose} testId="give-sheet">
      <QueryState query={catalogue}>
        {({ species: all, limits, bonds }) => (
          <>
            <SpeciesPicker species={all} chosen={species} onChoose={setSpecies} />
            <div className="adm-give">
              <SegmentedControl label="How" value={as} onChange={setAs} options={[{ value: 'duplicate', label: 'As a find', testId: 'give-duplicate' }, { value: 'separate', label: 'As one of its own', testId: 'give-separate' }]} />
              <Stepper label="How many" value={count} min={1} max={MOST} onChange={setCount} testId="give-count" />
            </div>
            <p className="muted">{EXPLAINED[as]}</p>
            {as === 'separate' && <ShapeFields shape={shape} limits={limits} bonds={bonds} onChange={setShape} />}
            <div className="adm-sheet-acts">
              <Button onClick={onClose}>Cancel</Button>
              <Button weight="primary" disabled={!species} onClick={() => setChecking(true)} data-testid="give-next">{species ? `Go on with ${species.name}` : 'Choose a Familiar'}</Button>
            </div>
          </>
        )}
      </QueryState>
    </Modal>
  )
}
