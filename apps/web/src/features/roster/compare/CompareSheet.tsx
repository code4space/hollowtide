import { useState, type CSSProperties, type ReactNode } from 'react'
import type { CreatureView, Element, FactView, UltimateView } from '@hollowtide/contracts'
import { elementIcon, roleIcon, statIcon, uiIcon } from '../../../lib/art'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { CreatureImage } from '../../../ui/CreatureImage'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { ErrorState } from '../../../ui/states'
import { STAT_NAMES } from '../creature/temperament'
import { RarityMark } from '../RarityMark'
import { useTeam } from '../team/useTeam'
import { Finder } from './Finder'
import { MEASURES, sidesOf, type Measure } from './sides'
import './compare.css'

const WIDE = '(min-width: 1100px)'
const nameOfMeasure = (measure: Measure) => (measure === 'power' ? 'power' : STAT_NAMES[measure])

const Elements = ({ elements }: { elements: Element[] }) => (
  elements.length
    ? <span className="roost-compare-elements">{elements.map((element) => <span key={element}><Icon src={elementIcon(element)} />{element}</span>)}</span>
    : <span>Nothing</span>
)
const Ability = ({ name, text, facts }: { name: string; text: string; facts?: FactView[] }) => (
  <div className="roost-compare-ability">
    <h4>{name}</h4>
    <p>{text}</p>
    {facts && <Facts facts={facts} size="small" />}
  </div>
)

function Head({ creature, onAway, children }: { creature: CreatureView; onAway: () => void; children?: ReactNode }) {
  const { species, level, star } = creature
  return (
    <div className="roost-compare-head" data-testid={`compare-${creature.id}`}>
      <button type="button" className="roost-compare-swap" aria-label={`Choose somebody instead of ${species.name}`} onClick={onAway} data-testid={`compare-swap-${creature.id}`}>
        <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" look={creature.bond.look} />
        <Icon src={uiIcon('refresh')} />
      </button>
      <h3>{species.name}</h3>
      <p>Lv {level}, {star} {star === 1 ? 'star' : 'stars'}</p>
      <RarityMark tier={species.tier} />
      {children}
    </div>
  )
}

function Stat({ measure, creatures }: { measure: Measure; creatures: CreatureView[] }) {
  return (
    <div className="roost-compare-stat">
      <h4><Icon src={statIcon(measure)} />{nameOfMeasure(measure)}</h4>
      {sidesOf(creatures, measure).map(({ value, share, best, lead }, index) => (
        <p key={creatures[index]!.id} data-best={best} style={{ '--share': share } as CSSProperties}>
          <span className="sr-only">{creatures[index]!.species.name}</span>
          <b>{value}</b>
          <i aria-hidden />
          <span className="roost-compare-lead">{best && `+${lead}`}</span>
        </p>
      ))}
    </div>
  )
}

interface RowProps {
  title: string
  creatures: CreatureView[]
  // Marks the row when they are not all alike
  by: (creature: CreatureView) => string
  children: (creature: CreatureView) => ReactNode
}
function Row({ title, creatures, by, children }: RowProps) {
  const differs = new Set(creatures.map(by)).size > 1
  return (
    <div className="roost-compare-row" data-differs={differs}>
      <h4>{title}{!differs && creatures.length > 1 && <small> the same</small>}</h4>
      {creatures.map((creature) => <div key={creature.id}>{children(creature)}</div>)}
    </div>
  )
}

const SLOTS = [['knack', 'Knack'], ['element', 'Element ability'], ['signature', 'Signature']] as const
const ultimateOf = ({ name, description, facts }: UltimateView) => <Ability name={name} text={description} facts={facts} />

function Sheet({ creatures }: { creatures: CreatureView[] }) {
  return (
    <>
      <section aria-label="Strengths">{MEASURES.map((measure) => <Stat key={measure} measure={measure} creatures={creatures} />)}</section>
      <Row title="In a fight" creatures={creatures} by={({ gist }) => gist}>{({ gist }) => <p>{gist}</p>}</Row>
      <Row title="Role" creatures={creatures} by={({ species }) => species.role}>{({ species }) => <span className="roost-compare-elements"><span><Icon src={roleIcon(species.role)} />{species.role}</span></span>}</Row>
      <Row title="Element" creatures={creatures} by={({ species }) => species.elements.join()}>{({ species }) => <Elements elements={species.elements} />}</Row>
      <Row title="Fears" creatures={creatures} by={({ species }) => species.weakTo.join()}>{({ species }) => <Elements elements={species.weakTo} />}</Row>
      <Row title="Shrugs off" creatures={creatures} by={({ species }) => species.resists.join()}>{({ species }) => <Elements elements={species.resists} />}</Row>
      {SLOTS.map(([slot, title]) => (
        <Row key={slot} title={title} creatures={creatures} by={({ skills }) => skills.filter((skill) => skill.slot === slot).map(({ name }) => name).join()}>
          {({ skills }) => skills.filter((skill) => skill.slot === slot).map(({ id, name, description, facts }) => <Ability key={id} name={name} text={description} facts={facts} />)}
        </Row>
      ))}
      <Row title="Ultimate" creatures={creatures} by={({ ultimate }) => ultimate.name}>{({ ultimate }) => ultimateOf(ultimate)}</Row>
      <Row title="Trait" creatures={creatures} by={({ trait }) => trait.name}>{({ trait }) => <Ability name={trait.name} text={trait.description} />}</Row>
      <Row title="Role gift" creatures={creatures} by={({ passive }) => passive.name}>{({ passive }) => <Ability name={passive.name} text={passive.description} />}</Row>
    </>
  )
}


interface Props {
  first: readonly string[]
  onClose: () => void
  // What can be done with each of them from here
  acts?: (creature: CreatureView) => ReactNode
}
// Two next to each other, three where there is room
export function CompareSheet({ first, onClose, acts }: Props) {
  const room = useMediaQuery(WIDE) ? 3 : 2
  const [picked, setIds] = useState(first)
  // The place being filled, null while all are chosen
  const [filling, setFilling] = useState<number | null>(null)
  const ids = picked.slice(0, room)
  const members = useTeam(ids)
  const creatures = members.flatMap(({ data }) => data ?? [])
  const lost = members.filter(({ data, error }) => !data && error)
  const seat = filling ?? (ids.length < 2 ? ids.length : null)

  function pick(id: string) {
    setIds(seat !== null && seat < ids.length ? ids.map((old, index) => (index === seat ? id : old)) : [...ids, id])
    setFilling(null)
  }
  const names = creatures.map(({ species }) => species.name).join(' and ')
  return (
    <Modal title="Side by side" onClose={onClose} testId="compare-sheet" width="wide">
      <div className="roost-compare" data-count={Math.max(2, creatures.length)} aria-label={names}>
        <div className="roost-compare-heads">
          {creatures.map((creature, index) => <Head key={creature.id} creature={creature} onAway={() => setFilling(index)}>{acts?.(creature)}</Head>)}
          {seat === null && ids.length < room && (
            <button type="button" className="roost-compare-more" onClick={() => setFilling(ids.length)} data-testid="compare-more"><Icon src={uiIcon('plus')} />A third</button>
          )}
        </div>
        {seat !== null ? <Finder without={ids} onPick={pick} /> : creatures.length === ids.length ? <Sheet creatures={creatures} />
          : lost.length > 0 && <ErrorState error={lost[0]!.error} onRetry={() => lost.forEach(({ retry }) => retry?.())} />}
      </div>
    </Modal>
  )
}
