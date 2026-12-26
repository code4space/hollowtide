import { useState } from 'react'
import type { AlmanacEntry } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Diorama, placeOf } from '../../diorama'
import { chapterOf } from '../chapters'
import { SizeChart } from './SizeChart'

export function Plate({ entry, size }: { entry: AlmanacEntry; size: string | null }) {
  const [view, setView] = useState<'front' | 'back'>('front')
  const { species, chapter } = entry
  const place = chapterOf(chapter).place
  return (
    <figure className="page-plate" data-element={chapter} data-known={Boolean(species)}>
      <Diorama
        element={placeOf(chapter)}
        sprite={species?.sprite}
        view={view}
        className="page-plate-picture"
        label={species ? `${species.name}, ${place}` : `${place}, with somebody hiding in it`}
        greeting={species ? `Say hello to ${species.name}` : undefined}
        onGreet={() => audio.play('notify')}
      >
        {!species && <span className="page-plate-stranger" aria-hidden><b>?</b></span>}
        {species && (
          <Button size="small" tone="dark" className="btn-icon page-plate-turn" aria-label={view === 'front' ? 'See it from behind' : 'See it from the front'} onClick={() => setView(view === 'front' ? 'back' : 'front')} data-testid="almanac-turn-around">
            <img src={uiIcon('refresh')} alt="" className="icon" width={24} height={24} />
          </Button>
        )}
      </Diorama>
      {species && size
        ? <SizeChart sprite={species.sprite} name={species.name} size={size} />
        : <figcaption className="page-plate-caption">{place}. Something moved, and then it did not.</figcaption>}
    </figure>
  )
}
