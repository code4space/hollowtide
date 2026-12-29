import type { MillView, MillWorkerView } from '@hollowtide/contracts'
import { programIcon, uiIcon } from '../../../lib/art'
import { Bar } from '../../../ui/Bar'
import { Button } from '../../../ui/Button'
import { CreatureImage } from '../../../ui/CreatureImage'
import { pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import { shareOf } from '../shift'
import { AT_WORK, timeWords } from '../words'
import type { Lit } from '../Mill'

interface Props {
  mill: MillView
  now: number
  lit: Lit
  onLight: (lit: Lit) => void
  onWorker: (worker: MillWorkerView) => void
  onEmpty: () => void
  onAllHome: () => void
}

// One card for every place, hanging from the edge of the quay
export function Board({ mill, now, lit, onLight, onWorker, onEmpty, onAllHome }: Props) {
  const { workers, places } = mill
  const done = workers.filter(({ ready }) => ready)
  const lights = (id: string) => ({ 'data-lit': lit === id, onPointerEnter: () => onLight(id), onPointerLeave: () => onLight(null), onFocus: () => onLight(id), onBlur: () => onLight(null) })
  return (
    <section className="mill-board" aria-label="Places at the mill">
      {done.length > 1 && (
        <Button weight="primary" className="mill-all-home" onClick={onAllHome} hint="h" data-testid="mill-all-home">Bring all {done.length} home</Button>
      )}
      <ul className="timber" data-places={places}>
        {workers.map((worker, index) => (
          <li key={worker.id}>
            <button type="button" className="mill-place" data-ready={worker.ready} {...lights(worker.id)} onClick={() => { pressed(); onWorker(worker) }} aria-keyshortcuts={String(index + 1)} data-testid={`mill-worker-${index}`}>
              <Working worker={worker} now={now} />
              <span className="keycap key-hint" aria-hidden>{index + 1}</span>
            </button>
          </li>
        ))}
        {Array.from({ length: Math.max(0, places - workers.length) }, (_, index) => {
          const seat = workers.length + index
          return (
            <li key={`free-${seat}`}>
              <button type="button" className="mill-place" data-free {...lights(`free-${seat}`)} onClick={() => { pressed(); onEmpty() }} aria-keyshortcuts={String(seat + 1)} data-testid="mill-free">
                <span className="mill-place-face"><Icon src={uiIcon('plus')} /></span>
                <strong>Free place</strong>
                <span className="mill-place-note">Send somebody</span>
                <span className="keycap key-hint" aria-hidden>{seat + 1}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Working({ worker, now }: { worker: MillWorkerView; now: number }) {
  const { creature: { species, bond }, program, ready, endsAt } = worker
  return (
    <>
      <span className="mill-place-face">
        <CreatureImage sprite={species.sprite} name={species.name} element={species.elements[0]!} alt="" look={bond.look} />
        <Icon src={programIcon(program)} />
      </span>
      <strong>{species.name}</strong>
      <span className="sr-only">, {AT_WORK[program]}, </span>
      <span className="mill-place-note">{ready ? 'Work is done' : timeWords(Date.parse(endsAt) - now)}</span>
      {!ready && <span className="mill-place-bar"><Bar label="Time spent" value={Math.round(shareOf(worker, now) * 100)} max={100} size="small" ticks={0} /></span>}
    </>
  )
}
