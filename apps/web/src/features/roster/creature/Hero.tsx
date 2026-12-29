import { useMemo, useState } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useVoices } from '../../../audio/useVoices'
import { roleIcon } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Icon } from '../../../ui/Icon'
import { Medal } from '../../../ui/Medal'
import { TypeBadge } from '../../../ui/TypeBadge'
import { Diorama } from '../../diorama'
import { ReadButton } from '../../mill'
import { StirringMark } from '../evolution/StirringMark'
import type { Prompt } from '../../../life/Familiar'
import type { Reactions } from '../../../life/reactions'
import { whoIs } from '../../../life/who'
import { stirringOf } from '../evolution/needs'
import { AwayNote } from './AwayNote'
import { FamilySheet } from './family/FamilySheet'
import { Marks } from './family/Marks'
import { Shine } from './stars/Shine'
import { StarRow } from './stars/StarRow'
import { StarSheet } from './stars/StarSheet'
import { StarUp } from './stars/StarUp'
import { mannerOf } from './temperament'
import './hero.css'

interface Props {
  creature: CreatureView
  react: Prompt | null
  shards: number | undefined
  onReact: (kind: Reactions) => void
  // Leads to its paths, null when they are open already
  onStir: (() => void) | null
}

function Growth({ creature }: { creature: CreatureView }) {
  const { exp, expToNext, level, levelCap } = creature
  return (
    <div className="roost-kin-growth">
      <div>
        {expToNext === null
          ? <span>Level {level} is as far as it goes with its stars.</span>
          : (
              <>
                <Bar kind="exp" label="Experience" value={exp} max={expToNext} />
                <span>{exp} of {expToNext} to level {level + 1}{level >= levelCap && ', needs another star'}</span>
              </>
            )}
      </div>
      <ReadButton creature={creature} />
    </div>
  )
}

export function Hero({ creature, react, shards, onReact, onStir }: Props) {
  const { species, level, star, maxStar, temperament, awayUntil } = creature
  const stirring = stirringOf(creature)
  const [sheet, setSheet] = useState<'stars' | 'family' | null>(null)
  const close = () => setSheet(null)
  useVoices([{ form: species.sprite, own: creature.bond.look.voice }])
  const who = useMemo(() => whoIs(creature), [creature])
  return (
    <section className="roost-kin-hero" aria-label={species.name}>
      <div className="roost-kin-window">
        <Diorama
          element={species.elements[0]!}
          sprite={species.sprite}
          who={who}
          react={react}
          label={`${species.name} at home`}
          greeting={`Greet ${species.name}`}
        >
          {star === maxStar && <Shine />}
        </Diorama>
      </div>
      <div className="pixel night roost-kin-plate">
        <div className="roost-kin-line">
          <Medal value={level} size="big" />
          <div className="roost-kin-who">
            <p className="roost-kin-kinds">
              {species.elements.map((element) => <TypeBadge key={element} element={element} />)}
              <span className="roost-kin-role"><Icon src={roleIcon(species.role)} size={16} /> {species.role}</span>
              <StarRow star={star} max={maxStar} />
            </p>
            <p className="roost-kin-manner"><strong>{temperament.name}</strong> by nature. It {mannerOf(temperament)}.</p>
          </div>
        </div>
        {awayUntil && <AwayNote until={awayUntil} />}
        <Growth creature={creature} />
        <Marks creature={creature} onFamily={() => setSheet('family')} />
        <StarUp creature={creature} shards={shards} onOpen={() => setSheet('stars')} />
        {stirring === 'ready' && onStir && (
          <button type="button" className="roost-kin-stir" onClick={onStir} data-testid="open-evolution">
            <StirringMark state="ready" />
            <span>Something in it is ready to change</span>
          </button>
        )}
      </div>
      {sheet === 'stars' && <StarSheet creature={creature} shards={shards} onReact={onReact} onClose={close} />}
      {sheet === 'family' && <FamilySheet creature={creature} onClose={close} />}
    </section>
  )
}
