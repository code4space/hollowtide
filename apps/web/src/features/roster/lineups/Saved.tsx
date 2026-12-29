import { useState, type FormEvent } from 'react'
import type { SavedLineup } from '@hollowtide/contracts'
import { useForgetLineupMutation, useSaveLineupMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { ErrorAlert } from '../../../ui/states'
import { useBack } from '../../../input'
import { toast } from '../../../ui/toast'
import { Faces } from './Faces'
import { sameCrew } from './sides'
import { useComers } from './useComers'
import './saved.css'

const LONGEST = 24
export interface Keeping { name: string; ids: string[] }

function NameForm({ first, label, onDone, onCancel }: { first: string; label: string; onDone: (name: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(first)
  useBack(onCancel)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim()) onDone(name.trim())
  }
  return (
    <form className="keep-name" onSubmit={submit}>
      <label><span className="sr-only">Name</span><input value={name} maxLength={LONGEST} autoFocus autoComplete="off" onFocus={({ target }) => target.select()} onChange={(event) => setName(event.target.value)} data-testid="lineup-name" /></label>
      <Button type="submit" size="small" weight="primary" disabled={!name.trim()} data-testid="lineup-name-done">{label}</Button>
      <Button size="small" onClick={onCancel}>Never mind</Button>
    </form>
  )
}

type Asking = 'name' | 'forget' | null
interface KeptProps {
  kept: SavedLineup
  team: string[]
  keeping: Keeping | null
  onTake: (ids: string[], note: string) => void
  onSave: (slot: number, name: string, ids: string[]) => void
  onForget: (slot: number) => void
  onCompare: (slot: number) => void
}

function Kept({ kept: { slot, name, creatureIds }, team, keeping, onTake, onSave, onForget, onCompare }: KeptProps) {
  const [asking, setAsking] = useState<Asking>(null)
  const { comers, missing } = useComers(creatureIds)
  useBack(asking === 'forget' ? () => setAsking(null) : null)
  const isYours = sameCrew(creatureIds, team)
  const acts = () => {
    if (asking === 'name') return <NameForm first={name} label="Rename" onCancel={() => setAsking(null)} onDone={(next) => { setAsking(null); if (next !== name) onSave(slot, next, creatureIds) }} />
    if (asking === 'forget') {
      return (
        <div className="keep-acts" role="group" aria-label={`Forget ${name}?`}>
          <p>Forget this lineup? Nobody leaves you.</p>
          <Button size="small" tone="red" onClick={() => { setAsking(null); onForget(slot) }} data-testid={`forget-sure-${slot}`}>Forget it</Button>
          <Button size="small" autoFocus onClick={() => setAsking(null)}>Keep it</Button>
        </div>
      )
    }
    if (keeping) return <div className="keep-acts"><Button size="small" onClick={() => onSave(slot, keeping.name, keeping.ids)} data-testid={`replace-${slot}`}>Put it here instead</Button></div>
    return (
      <div className="keep-acts">
        <Button size="small" weight="primary" disabled={!comers.length || isYours} onClick={() => onTake(comers, [`${name}.`, missing].filter(Boolean).join(' '))} data-testid={`load-${slot}`}>{isYours ? 'Your team' : 'Take'}</Button>
        <Button size="small" onClick={() => onCompare(slot)}>Compare</Button>
        <Button size="small" onClick={() => setAsking('name')} data-testid={`rename-${slot}`}>Rename</Button>
        <Button size="small" weight="quiet" onClick={() => setAsking('forget')} data-testid={`forget-${slot}`}>Forget</Button>
      </div>
    )
  }
  return (
    <li className="slot keep-place" data-testid={`kept-${slot}`}>
      <span className="keep-number" aria-hidden>{slot}</span>
      <Faces ids={creatureIds} />
      <div className="keep-text"><h4>{name}</h4>{missing && <p><Icon src={uiIcon('info')} size={16} />{missing}</p>}</div>
      {acts()}
    </li>
  )
}

function Free({ slot, offer, onSave }: { slot: number; offer: Keeping | null; onSave: KeptProps['onSave'] }) {
  const [naming, setNaming] = useState(false)
  return (
    <li className="keep-place" data-free="true" data-testid={`free-${slot}`}>
      <span className="keep-number" aria-hidden>{slot}</span>
      {naming && offer
        ? <NameForm first={offer.name} label="Keep" onCancel={() => setNaming(false)} onDone={(name) => { setNaming(false); onSave(slot, name, offer.ids) }} />
        : <><span className="keep-text">Free place</span>{offer && <Button size="small" onClick={() => setNaming(true)} data-testid={`keep-here-${slot}`}>Keep your team here</Button>}</>}
    </li>
  )
}

interface Props extends Pick<KeptProps, 'team' | 'onTake' | 'onCompare'> {
  saved: SavedLineup[]
  slots: number
  // Waits for a place, all of them are taken
  keeping: Keeping | null
  onKept: () => void
}

export function Saved({ saved, slots, team, keeping, onKept, onTake, onCompare }: Props) {
  const [save, saving] = useSaveLineupMutation()
  const [forget, forgetting] = useForgetLineupMutation()
  const yours = saved.some(({ creatureIds }) => sameCrew(creatureIds, team))
  const offer = team.length && !yours ? { name: 'My team', ids: team } : null
  async function keep(slot: number, name: string, creatureIds: string[]) {
    const { error } = await save({ slot, name, creatureIds })
    if (error) return
    audio.play('teamIn')
    toast(`${name} is in place ${slot}`, { icon: uiIcon('bookmark') })
    if (keeping) onKept()
  }
  return (
    <div className="keep" data-testid="saved-lineups">
      {keeping ? <p role="status"><b>Every place is taken.</b> Which one makes room for {keeping.name}?</p> : <p>Lineups you want to find again. They hold names, not Familiars, so one may stand in several.</p>}
      <ErrorAlert error={saving.error ?? forgetting.error} />
      <ol className="keep-places">
        {Array.from({ length: slots }, (_, at) => at + 1).map((slot) => {
          const kept = saved.find((one) => one.slot === slot)
          return kept
            ? <Kept key={slot} kept={kept} team={team} keeping={keeping} onTake={onTake} onSave={(...what) => void keep(...what)} onForget={(which) => void forget(which)} onCompare={onCompare} />
            : <Free key={slot} slot={slot} offer={offer} onSave={(...what) => void keep(...what)} />
        })}
      </ol>
      {keeping && <Button onClick={onKept}>Leave them as they are</Button>}
    </div>
  )
}
