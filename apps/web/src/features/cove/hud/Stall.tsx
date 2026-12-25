import { useState } from 'react'
import type { Balances, Treat } from '@hollowtide/contracts'
import { useSwapTreatsMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { personOf, resourceIcon, uiIcon } from '../../../lib/art'
import { FOODS, RESOURCE_NAMES, TREATS } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'
import { ErrorAlert } from '../../../ui/states'
import { Art } from './Art'

interface ShelfProps { label: string; treats: readonly Treat[]; balances: Balances; picked: Treat | null; empties: boolean; onPick: (treat: Treat) => void }

const Tray = ({ label, treats, balances, picked, empties, onPick }: ShelfProps) => (
  <fieldset className="cove-tray">
    <legend>{label}</legend>
    <ul>
      {treats.map((treat) => (
        <li key={treat}>
          <button type="button" className="slot" aria-pressed={picked === treat} disabled={empties && !balances[treat]} onClick={() => onPick(treat)}>
            <Art src={resourceIcon(treat)} standIn={uiIcon(FOODS.some((food) => food === treat) ? 'heart' : 'chest')} />
            <span>{RESOURCE_NAMES[treat]}</span>
            <span className="num">{balances[treat]}</span>
          </button>
        </li>
      ))}
    </ul>
  </fieldset>
)

export function Stall({ balances, left, onClose }: { balances: Balances; left: number; onClose: () => void }) {
  const [give, setGive] = useState<Treat | null>(null)
  const [take, setTake] = useState<Treat | null>(null)
  const [swap, { isLoading, error }] = useSwapTreatsMutation()

  async function trade() {
    if (!give || !take) return
    const result = await swap({ give, take })
    if (!result.data) return
    audio.play('reward')
    setGive(null)
    setTake(null)
  }

  return (
    <Modal title="Oddment's stall" onClose={onClose} testId="cove-stall" width="wide">
      <div className="cove-stall">
        <p className="cove-says">
          <img src={personOf('odd')} alt="" width={96} height={96} draggable={false} />
          <span>{left > 0 ? `"One thing for one other thing. ${left === 1 ? 'Once more' : `${left} times`} today. After that I have to count my buttons."` : '"That is all for today. The buttons will not count themselves."'}</span>
        </p>
        <Tray label="You give" treats={TREATS} balances={balances} picked={give} empties onPick={(treat) => { setGive(treat); setTake(null) }} />
        {give && <Tray label="You get" treats={TREATS.filter((treat) => treat !== give)} balances={balances} picked={take} empties={false} onPick={setTake} />}
        <ErrorAlert error={error} />
        <Button weight="primary" disabled={!give || !take || left < 1 || isLoading} onClick={() => void trade()} data-testid="cove-swap">
          {give && take ? `Swap a ${RESOURCE_NAMES[give]} for a ${RESOURCE_NAMES[take]}` : 'Pick one of each'}
        </Button>
      </div>
    </Modal>
  )
}
