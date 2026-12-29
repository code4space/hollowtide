import type { Outlook } from '../../../api/endpoints'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Skeleton } from '../../../ui/states'
import { differencesOf, AXES } from './axes'
import { Faces } from './Faces'
import { ShapePair } from './Shape'
import { useShapeOf, type Choice } from './sides'
import { useComers } from './useComers'
import './versus.css'

interface SideProps { title: string; choice: Choice; choices: Choice[]; onPick: (key: string) => void; onTake: (ids: string[], note: string) => void; testId: string }

function Side({ title, choice, choices, onPick, onTake, testId }: SideProps) {
  const { comers, missing } = useComers(choice.ids)
  return (
    <div className="versus-side">
      <label>
        <span>{title}</span>
        <select className="versus-pick" value={choice.key} onChange={(event) => onPick(event.target.value)} data-testid={testId}>
          {choices.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <span className="versus-who"><Icon src={choice.icon} /><Faces ids={choice.ids} /></span>
      {missing && <p className="versus-missing">{missing}</p>}
      <Button size="small" disabled={!comers.length} onClick={() => onTake(comers, `${choice.name}.`)} data-testid={`${testId}-take`}>Take this one</Button>
    </div>
  )
}

interface Props {
  choices: Choice[]
  left: string
  right: string
  outlook: Outlook
  onPick: (left: string, right: string) => void
  onTake: (ids: string[], note: string) => void
}

// Two next to each other: one chart, and what differs most in words
export function Versus({ choices, left, right, outlook, onPick, onTake }: Props) {
  const one = choices.find(({ key }) => key === left) ?? choices[0]
  const other = choices.find(({ key }) => key === right && key !== one?.key) ?? choices.find(({ key }) => key !== one?.key)
  const [mine, theirs] = [useShapeOf(one, outlook), useShapeOf(other, outlook)]
  if (!one || !other) return <p>It takes two to compare. Bring a team together first.</p>
  // Picking what stands opposite trades the places
  const pickLeft = (key: string) => onPick(key, key === other.key ? one.key : other.key)
  const pickRight = (key: string) => onPick(key === one.key ? other.key : one.key, key)
  const pair = mine.axes && theirs.axes && { left: { name: one.name, axes: mine.axes }, right: { name: other.name, axes: theirs.axes } }
  const differences = pair ? differencesOf(pair.left, pair.right) : []
  return (
    <div className="versus" data-testid="versus">
      <Side title="This one" choice={one} choices={choices} onPick={pickLeft} onTake={onTake} testId="versus-left" />
      <Side title="Beside" choice={other} choices={choices} onPick={pickRight} onTake={onTake} testId="versus-right" />
      <div className="versus-shape">
        {pair ? <ShapePair {...pair} /> : mine.waiting || theirs.waiting ? <Skeleton height={200} /> : <p>Could not measure one of them just now.</p>}
      </div>
      {pair && (
        <section className="versus-words" aria-live="polite">
          <h3>What differs most</h3>
          {differences.length ? <ol data-testid="differences">{differences.map(({ id, text }) => <li key={id}><Icon src={AXES[id].icon} />{text}</li>)}</ol> : <p>Hardly anything. Take whom you like better.</p>}
        </section>
      )}
    </div>
  )
}
