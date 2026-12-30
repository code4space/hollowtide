import { useState } from 'react'
import type { AuditChange, Catalogue, FamiliarLine, FamiliarShape, PlayerSheet } from '@hollowtide/contracts/admin'
import { useEditFamiliarMutation, useGetCatalogueQuery } from '../../api/officeApi'
import { Select } from '../../parts/Controls'
import { DeedSheet } from '../../parts/DeedSheet'
import { Creature } from './Creature'
import { ShapeFields } from './ShapeFields'

const NAMES: [string, (shape: FamiliarShape) => number][] = [
  ['Level', ({ level }) => level], ['Stars', ({ star }) => star], ['Role ability', ({ ranks }) => ranks.role], ['Element ability', ({ ranks }) => ranks.element], ['Signature ability', ({ ranks }) => ranks.signature], ['Bond', ({ affinity }) => affinity],
]
const differences = (before: FamiliarShape, after: FamiliarShape): AuditChange[] =>
  NAMES.filter(([, read]) => read(before) !== read(after)).map(([what, read]) => ({ what, before: read(before), after: read(after) }))

function Editor({ player, familiar, catalogue, onClose }: { player: PlayerSheet; familiar: FamiliarLine; catalogue: Catalogue; onClose: () => void }) {
  const [edit] = useEditFamiliarMutation()
  const [shape, setShape] = useState<FamiliarShape>({ level: familiar.level, star: familiar.star, ranks: { ...familiar.ranks }, affinity: familiar.affinity })
  const [speciesId, setSpeciesId] = useState(familiar.speciesId)
  const family = catalogue.species.find(({ id }) => id === familiar.speciesId)?.family
  const forms = catalogue.species.filter((one) => one.family === family)
  const form = forms.find(({ id }) => id === speciesId)
  const changes = [...(speciesId === familiar.speciesId ? [] : [{ what: 'Form', before: familiar.name, after: form?.name ?? '' }]), ...differences(familiar, shape)]

  return (
    <DeedSheet
      title={`Change ${familiar.name}`} action="Save the change" width="wide" onClose={onClose} changes={changes} ready={changes.length > 0}
      send={({ requestId, reason }) => edit({ player: player.id, id: familiar.id, requestId, reason, speciesId, ...shape })}
    >
      <Creature familiar={form ?? familiar} />
      {forms.length > 1 && <Select label="Form" value={speciesId} options={forms.map(({ id, name }) => ({ value: id, label: name }))} onChange={setSpeciesId} disabled={Boolean(familiar.busy)} testId="edit-form" />}
      {forms.length > 1 && familiar.busy && <p className="muted">Its form can change when it is back: it is {familiar.busy}.</p>}
      <ShapeFields shape={shape} limits={catalogue.limits} bonds={catalogue.bonds} onChange={setShape} />
    </DeedSheet>
  )
}

export function EditSheet(props: { player: PlayerSheet; familiar: FamiliarLine; onClose: () => void }) {
  const { data } = useGetCatalogueQuery()
  return data ? <Editor {...props} catalogue={data} /> : null
}
