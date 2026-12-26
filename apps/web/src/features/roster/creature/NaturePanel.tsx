import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../../api/endpoints'
import { Button } from '../../../ui/Button'
import { Explained } from '../dossier/Explained'
import { Gifts, Matchups } from '../dossier/Gifts'
import { StatRows } from './StatRows'
import { StoryTeaser } from './StoryTeaser'
import { effectOf } from './temperament'
import './nature.css'

export function NaturePanel({ creature, onCompare }: { creature: CreatureView; onCompare: () => void }) {
  const hasAlmanac = useGetPlayerQuery().data?.journey.open.includes('almanac') ?? false
  const { species, temperament, gist, wins } = creature
  return (
    <>
      <section aria-labelledby="stats-title">
        <header className="roost-kin-title">
          <h2 id="stats-title">Strengths</h2>
          <Button tone="dark" hint="c" onClick={onCompare} data-testid="compare-kin">Compare with...</Button>
        </header>
        <p className="roost-kin-gist"><Explained text={gist} /></p>
        <StatRows creature={creature} />
        <p className="roost-nature-line"><strong>{temperament.name} temperament.</strong> {effectOf(temperament)}.</p>
      </section>
      <section aria-labelledby="gifts-title">
        <h2 id="gifts-title" className="roost-kin-title">What sets it apart</h2>
        <Gifts creature={creature} />
        <Matchups species={species} />
      </section>
      <section aria-labelledby="story-title">
        <h2 id="story-title" className="roost-kin-title">Its story</h2>
        <p>{wins === 0 ? 'You have not won a battle together yet.' : wins === 1 ? 'You have won one battle together.' : `You have won ${wins} battles together.`}</p>
        {hasAlmanac && <StoryTeaser species={species} />}
      </section>
    </>
  )
}
