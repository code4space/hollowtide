import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView, StarUpView, Stats } from '@hollowtide/contracts'
import { useStarUpMutation } from '../../../../api/endpoints'
import { useOwnSounds } from '../../../../audio/OwnSounds'
import { noteUp } from '../../../../audio/tuning'
import { rungIcon, statIcon, uiIcon, type Rung as RungIcon } from '../../../../lib/art'
import type { Reactions } from '../../../../life/reactions'
import { Button } from '../../../../ui/Button'
import { Modal } from '../../../../ui/Modal'
import { ErrorAlert } from '../../../../ui/states'
import { STAT_NAMES, STAT_ORDER } from '../temperament'
import { GrowthRows, type GrowthRow } from '../upgrade/GrowthRows'
import { Opens } from '../upgrade/Opens'
import { PayButton } from '../upgrade/PayButton'
import { Price } from '../upgrade/Price'
import { costsOf, isShort } from '../upgrade/costs'
import { Rungs } from '../upgrade/Rungs'
import { BigStars } from './BigStars'
import './starSheet.css'

const ICONS: Record<number, RungIcon> = { 3: 'steady', 4: 'practised', 5: 'radiant' }
const iconOfStar = (star: number) => rungIcon(ICONS[star] ?? 'steady')
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

const statRows = ({ from, to }: { from: Stats; to: Stats }): GrowthRow[] =>
  STAT_ORDER.map((stat) => ({ icon: statIcon(stat), label: capital(STAT_NAMES[stat]), from: String(from[stat]), to: String(to[stat]) }))
const rowsOfStar = ({ levelCap: { from, to }, stats }: StarUpView): GrowthRow[] =>
  [{ icon: uiIcon('flag'), label: 'Highest level', from: String(from), to: String(to) }, ...statRows(stats)]

interface PlanProps { creature: CreatureView; next: StarUpView; shards: number | undefined; onPay: () => Promise<unknown> }

function Plan({ creature, next, shards, onPay }: PlanProps) {
  const costs = costsOf({ shards: next.shards }, shards === undefined ? undefined : { shard: shards }, creature.mastery)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  const ahead = creature.starRungs.filter(({ star, reached }) => !reached && star !== next.star)
  return (
    <>
      <h3 ref={title} tabIndex={-1}>What star {next.star} brings</h3>
      <GrowthRows rows={rowsOfStar(next)} label={`From ${creature.star} to ${next.star} stars`} />
      {next.opens && <Opens icon={iconOfStar(next.star)} {...next.opens} />}
      {ahead.length > 0 && <Rungs label="Still ahead" rungs={ahead.map(({ star, ...rung }) => ({ ...rung, key: star, icon: iconOfStar(star), at: `Star ${star}` }))} />}
      <Price costs={costs}>{isShort(costs) && <p className="roost-price-hint">Shards come with the goals of <Link to="/journal">your Journal</Link>, and when you befriend a kind you already know.</p>}</Price>
      <PayButton costs={costs} label={`Light star ${next.star}`} onPay={onPay} testId="star-up" />
    </>
  )
}

// What has just come with a star, the numbers still running
const Lit = ({ lit }: { lit: StarUpView }) => (
  <section className="roost-star-lit" aria-labelledby="star-lit" data-testid="star-lit">
    <h3 id="star-lit">{lit.star} stars</h3>
    <GrowthRows rows={rowsOfStar(lit)} label="What grew" rolls />
    {lit.opens && <Opens icon={iconOfStar(lit.star)} {...lit.opens} />}
  </section>
)

const FIRST_LIT = 2

interface Props { creature: CreatureView; shards: number | undefined; onReact: (kind: Reactions) => void; onClose: () => void }

export function StarSheet({ creature, shards, onReact, onClose }: Props) {
  const [starUp, request] = useStarUpMutation()
  const [lit, setLit] = useState<StarUpView | null>(null)
  const sounds = useOwnSounds()
  const { star, maxStar, starNext: next, starRungs, species } = creature

  async function pay() {
    const { data } = await starUp(creature.id)
    if (!data || !next) return
    if (next.star === maxStar) sounds.play('radiant')
    else sounds.play('starLit', { pitch: noteUp(next.star - FIRST_LIT) })
    setLit(next)
    onReact('levelUp')
  }

  return (
    <Modal title={`The stars of ${species.name}`} onClose={onClose} testId="star-sheet">
      <div className="roost-star-sheet">
        <BigStars key={star} star={star} max={maxStar} fresh={lit !== null} />
        <p className="sr-only" role="status">{lit && `${lit.star} stars. It can grow to level ${lit.levelCap.to} now.${lit.opens ? ` New: ${lit.opens.name}.` : ''}`}</p>
        {lit
          ? <><Lit lit={lit} /><Button weight="primary" autoFocus onClick={next ? () => setLit(null) : onClose} data-testid="star-on">{next ? 'What comes next' : 'Beautiful'}</Button></>
          : next
            ? <Plan key={next.star} creature={creature} next={next} shards={shards} onPay={pay} />
            : <Rungs label="What its stars gave" rungs={starRungs.map(({ star: at, ...rung }) => ({ ...rung, key: at, icon: iconOfStar(at), at: `Star ${at}` }))} />}
        <ErrorAlert error={request.error} />
      </div>
    </Modal>
  )
}
