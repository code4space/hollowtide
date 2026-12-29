import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { MasteryView, MillWorkerView, ShiftResult, StartShiftBody } from '@hollowtide/contracts'
import { useBringHomeMutation, useStartShiftMutation } from '../../../api/endpoints'
import { useOwnSounds } from '../../../audio/OwnSounds'
import { noteUp } from '../../../audio/tuning'
import { useVoices } from '../../../audio/useVoices'
import { masteryIcon, treasureIcon } from '../../../lib/art'
import { whoIs } from '../../../life/who'
import { Button } from '../../../ui/Button'
import { CreatureSprite } from '../../../ui/CreatureSprite'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { RewardList } from '../../../ui/RewardList'
import { ErrorAlert } from '../../../ui/states'
import { useHush } from '../../guide/hush'
import { firstColors } from '../../hub/scene/firstColors'
import { hourNow } from '../../hub/scene/light'
import { roomFor } from '../experience'
import { Learned } from '../parts/Learned'

export interface Return { worker: MillWorkerView; result: ShiftResult }
interface Props {
  // Taken when the show begins, the mill forgets them at once
  workers: readonly MillWorkerView[]
  // A picture of the yard to stand in
  porch: string | null
  // How far a Familiar could still be taught
  ceilingFor: (id: string) => number
  onAgain: (sent: readonly StartShiftBody[]) => void
  onClose: () => void
}

const planOf = ({ creature, program, hours }: MillWorkerView): StartShiftBody => ({ creatureId: creature.id, program, hours })

// Calls them in, one after the other
function useReturns(workers: readonly MillWorkerView[]) {
  const [bring] = useBringHomeMutation()
  const [state, setState] = useState<{ home: Return[]; error: unknown; busy: boolean }>({ home: [], error: null, busy: true })
  const begun = useRef(false)
  const callIn = useCallback(async (waiting: readonly MillWorkerView[]) => {
    setState((old) => ({ ...old, busy: true, error: null }))
    for (const worker of waiting) {
      const answer = await bring(worker.id)
      // The others are still waiting
      if (answer.error) setState((old) => ({ ...old, error: answer.error }))
      else setState((old) => ({ ...old, home: [...old.home, { worker, result: answer.data }] }))
    }
    setState((old) => ({ ...old, busy: false }))
  }, [bring])
  useEffect(() => {
    if (begun.current) return
    begun.current = true
    void callIn(workers)
  }, [callIn, workers])
  const missing = workers.filter(({ id }) => !state.home.some(({ worker }) => worker.id === id))
  return { ...state, missing, tryAgain: () => void callIn(missing) }
}

// Whoever is done comes to the front and shows what it has learned
export function Homecoming({ workers, porch, ceilingFor, onAgain, onClose }: Props) {
  const { home, busy, error, missing, tryAgain } = useReturns(workers)
  const [start, sending] = useStartShiftMutation()
  const [refusal, setRefusal] = useState<unknown>(null)
  const sent = useRef<StartShiftBody[]>([])
  const [told, setTold] = useState<readonly string[]>([])
  const [rush, setRush] = useState(false)
  useHush(true)
  useVoices(useMemo(() => workers.map(({ creature: { species, bond } }) => ({ form: species.sprite, own: bond.look.voice })), [workers]))
  const sounds = useOwnSounds()
  const arrives = home.length > 0
  useEffect(() => { if (arrives) sounds.play('millHome') }, [sounds, arrives])
  const early = home.some(({ result }) => result.early)
  const settled = !busy && told.length === home.length
  const useful = home.filter(({ worker, result }) => worker.program !== 'wheel' || roomFor(result.creature, ceilingFor(result.creature.id)) > 0)
  const many = workers.length > 1

  async function again() {
    setRefusal(null)
    let trouble: unknown = null
    for (const plan of useful.map(({ worker }) => planOf(worker)).filter(({ creatureId }) => !sent.current.some((one) => one.creatureId === creatureId))) {
      const { error: refused } = await start(plan)
      if (refused) trouble = refused
      else sent.current.push(plan)
    }
    if (trouble) return setRefusal(trouble)
    onAgain(sent.current)
  }

  return (
    <Modal title={early ? 'Home early' : 'Work is done'} onClose={onClose} width={many ? 'wide' : 'normal'} testId="mill-homecoming">
      <ul className="mill-home" data-many={many || undefined} onClick={() => setRush(true)}>
        {home.map(({ worker, result }, index) => (
          <Arrival key={worker.id} result={result} place={index} porch={porch} rush={rush} onDone={() => setTold((all) => (all.includes(worker.id) ? all : [...all, worker.id]))} />
        ))}
      </ul>
      {busy && <p className="mill-hint" role="status">Somebody is on the way down...</p>}
      {error !== null && <ErrorAlert error={error} />}
      {settled && home.length > 0 && !early && useful.length < home.length && (
        <p className="mill-hint">{many ? 'Not everybody has something left to learn at the wheel.' : 'It has nothing left to learn at the wheel.'}</p>
      )}
      {refusal !== null && <ErrorAlert error={refusal} />}
      <div className="mill-actions">
        {error !== null && missing.length > 0 && <Button tone="orange" onClick={tryAgain} data-testid="mill-home-retry">Call again</Button>}
        {!early && useful.length > 0 && (
          <Button tone="orange" disabled={busy || sending.isLoading} onClick={() => void again()} data-testid="mill-again">{many ? 'All again' : 'Again'}</Button>
        )}
        <Button weight="primary" onClick={settled || error !== null ? onClose : () => setRush(true)} data-focus-first data-testid="mill-home-done">{settled || error !== null ? 'Well done' : 'Go on'}</Button>
      </div>
    </Modal>
  )
}

const BETWEEN = 420
// The crest answers once the echo has come in
const CREST_WAITS = 900
const hasRisen = ({ gifts, earned }: MasteryView, echoes: number) => gifts.some(({ at }) => at <= earned && at > earned - echoes)

interface ArrivalProps { result: ShiftResult; place: number; porch: string | null; rush: boolean; onDone: () => void }

function Arrival({ result, place, porch, rush, onDone }: ArrivalProps) {
  const { creature, levelBefore, expGained, echoes, mastery, balances, text, early } = result
  const [counted, setCounted] = useState(false)
  const { species: { name, sprite } } = creature
  const grown = creature.level > levelBefore
  const sounds = useOwnSounds()
  useEffect(() => {
    if (!counted || !echoes) return
    sounds.play('echoIn')
    if (mastery && hasRisen(mastery, echoes)) sounds.play('familyRank', { pitch: noteUp(mastery.rank - 1), delay: CREST_WAITS })
  }, [sounds, counted, echoes, mastery])
  function done() {
    setCounted(true)
    onDone()
  }
  return (
    <li className="mill-arrival" style={{ '--i': place } as CSSProperties} data-testid="mill-arrival">
      <span className="slot mill-porch" style={{ backgroundImage: porch ? `url(${porch})` : firstColors(hourNow()) }}>
        <CreatureSprite sprite={sprite} view="front" className="mill-figure" {...whoIs(creature)} react={early ? { kind: 'greet', key: 'home' } : grown && counted ? { kind: 'levelUp', key: 'grown' } : { kind: 'win', key: 'home' }} />
      </span>
      <div className="mill-arrival-news">
        <strong className="type-title">{name}</strong>
        <p className="mill-line">{text}</p>
        {expGained > 0 ? <Learned creature={creature} levelBefore={levelBefore} gained={expGained} delay={BETWEEN * (place + 1)} rush={rush} onDone={done} /> : <Empty onDone={done} />}
        {counted && echoes > 0 && (
          <p className="mill-rang" data-testid="mill-echo">
            <Icon src={treasureIcon('echoes')} size={32} /> +{echoes} {echoes === 1 ? 'echo' : 'echoes'} of its family
            {mastery && <span><Icon src={masteryIcon(mastery.rank)} /> {mastery.name}{mastery.next !== null && `, ${mastery.earned} of ${mastery.next}`}</span>}
          </p>
        )}
      </div>
      {counted && <RewardList balances={balances} />}
    </li>
  )
}

// Nothing to count, so nothing to wait for
function Empty({ onDone }: { onDone: () => void }) {
  const begun = useRef(false)
  useEffect(() => {
    if (begun.current) return
    begun.current = true
    onDone()
  }, [onDone])
  return null
}
