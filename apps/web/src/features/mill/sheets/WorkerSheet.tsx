import type { MillWorkerView, ProgramView } from '@hollowtide/contracts'
import { programIcon } from '../../../lib/art'
import { whoIs } from '../../../life/who'
import { Bar } from '../../../ui/Bar'
import { Button } from '../../../ui/Button'
import { Familiar } from '../../../life/Familiar'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { AT_WORK, expWords, KEEPS, levelWords, timeWords } from '../words'
import { shareOf } from '../shift'

interface Props { worker: MillWorkerView; program: ProgramView; now: number; onHome: () => void; onClose: () => void }

// How it is getting on, and the way home
export function WorkerSheet({ worker, program, now, onHome, onClose }: Props) {
  const { creature, forecast, soFar, endsAt } = worker
  const { species: { name, sprite }, level } = creature
  return (
    <Modal title={name} onClose={onClose} testId="mill-worker-sheet">
      <div className="mill-worker">
        <Familiar form={sprite} className="mill-figure" {...whoIs(creature)} hold={worker.program === 'songs' ? 'sing' : null} />
        <div className="stack">
          <p className="mill-task"><Icon src={programIcon(worker.program)} size={48} /><span><strong>{program.name}</strong><br />{AT_WORK[worker.program]}</span></p>
          <Bar label="Time spent" value={Math.round(shareOf(worker, now) * 100)} max={100} />
          <p><strong>Done in {timeWords(Date.parse(endsAt) - now)}.</strong></p>
          {forecast.exp > 0 && <p>Then: {expWords(forecast)}, {levelWords(level, forecast.levelTo)}.</p>}
          {forecast.also && <p>{forecast.also}.</p>}
        </div>
      </div>
      <p className="mill-hint" data-testid="mill-keeps">{KEEPS[worker.program](soFar)}</p>
      <div className="mill-actions">
        <Button tone="orange" onClick={onHome} data-testid="mill-call-home">Bring {name} home now</Button>
        <Button weight="primary" onClick={onClose} data-focus-first data-testid="mill-leave-it">Let it work</Button>
      </div>
    </Modal>
  )
}
