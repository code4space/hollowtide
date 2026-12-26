import { lazy, Suspense, useState } from 'react'
import type { AlmanacEntry, SpeciesView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { figureOf, sheetOf, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Diorama } from '../../diorama'
import { chapterOf, isInColour } from '../chapters'
import { SizeChart } from './SizeChart'

const Giant = lazy(() => import('./Giant'))

const PlateButton = ({ label, icon, onClick, testId }: { label: string; icon: string; onClick: () => void; testId: string }) => (
  <Button size="small" tone="dark" className="btn-icon page-plate-turn" aria-label={label} title={label} onClick={onClick} data-testid={testId}>
    <img src={uiIcon(icon)} alt="" className="icon" width={24} height={24} />
  </Button>
)

function FamiliarPicture({ species, place, chapter }: { species: SpeciesView; place: string; chapter: AlmanacEntry['chapter'] }) {
  const [view, setView] = useState<'front' | 'back'>('front')
  return (
    <Diorama
      element={chapter} sprite={species.sprite} view={view} className="page-plate-picture"
      label={`${species.name}, ${place}`} greeting={`Say hello to ${species.name}`} onGreet={() => audio.play('notify')}
    >
      <PlateButton label={view === 'front' ? 'See it from behind' : 'See it from the front'} icon="refresh" onClick={() => setView(view === 'front' ? 'back' : 'front')} testId="almanac-turn-around" />
    </Diorama>
  )
}

// Far too large for its page, and best left asleep
function SleeperPicture({ species, place, settled }: { species: SpeciesView; place: string; settled: boolean }) {
  const [asleep, setAsleep] = useState(settled)
  return (
    <Diorama element="sleeper" className="page-plate-picture" label={`${species.name}, ${place}, ${asleep ? 'asleep' : 'awake'}`}>
      <Suspense><Giant sprite={species.sprite} asleep={asleep} /></Suspense>
      {settled && <PlateButton label={asleep ? 'See it awake' : 'Let it sleep'} icon={asleep ? 'magnifier' : 'sleep'} onClick={() => setAsleep(!asleep)} testId="almanac-wake" />}
    </Diorama>
  )
}

const Stranger = ({ place, chapter }: { place: string; chapter: AlmanacEntry['chapter'] }) => (
  <Diorama element={chapter} className="page-plate-picture" label={`${place}, with somebody hiding in it`}>
    <span className="page-plate-stranger" aria-hidden><b>?</b></span>
  </Diorama>
)

export function Plate({ entry, size }: { entry: AlmanacEntry; size: string | null }) {
  const { species, chapter } = entry
  const { place } = chapterOf(chapter)
  const isSleeper = chapter === 'sleeper'
  return (
    <figure className="page-plate" data-element={chapter} data-known={Boolean(species)}>
      {!species && <Stranger place={place} chapter={chapter} />}
      {species && (isSleeper ? <SleeperPicture species={species} place={place} settled={isInColour(entry)} /> : <FamiliarPicture species={species} place={place} chapter={chapter} />)}
      {species && size
        ? <SizeChart picture={isSleeper ? figureOf(species.sprite) : sheetOf(species.sprite)} name={species.name} size={size} />
        : <figcaption className="page-plate-caption">{place}. Something moved, and then it did not.</figcaption>}
    </figure>
  )
}
