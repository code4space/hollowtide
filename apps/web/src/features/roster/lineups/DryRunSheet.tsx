import type { DryRunView } from '@hollowtide/contracts'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { ErrorState } from '../../../ui/states'
import type { Foes } from '../crew/outlook'
import { Faces } from './Faces'
import { rehearsalFor, useDryRun } from './useDryRun'
import './dryRun.css'

const DOZEN = 12

function Tally({ result }: { result: DryRunView | null }) {
  const fights = result?.fights ?? DOZEN
  return (
    <span className="rehearse-tally" data-done={result !== null} aria-hidden>
      {Array.from({ length: fights }, (_, at) => <i key={at} data-won={result ? at < result.won : undefined} style={{ animationDelay: `calc(${at} * var(--motion-stagger))` }} />)}
    </span>
  )
}

const howOften = (share: number, fights: number) => {
  const times = Math.round(share * fights)
  return times >= fights ? 'every time' : times === 1 ? 'once' : `${times} times`
}

function Outcome({ result: { fights, won, rounds, falls, text, advice } }: { result: DryRunView }) {
  const fallen = falls.filter(({ share }) => share > 0)
  return (
    <>
      <p className="rehearse-won" data-testid="dry-run-won">Won <b>{won}</b> of {fights}</p>
      <p>{text}</p>
      <dl className="rehearse-facts">
        {rounds !== null && <div><dt><Icon src={uiIcon('clock')} />A win takes</dt><dd>about {Math.round(rounds)} {Math.round(rounds) === 1 ? 'round' : 'rounds'}</dd></div>}
        <div>
          <dt><Icon src={uiIcon('skull')} />Who falls</dt>
          <dd>{fallen.length ? fallen.map(({ id, name, share }) => <span key={id}>{name} {howOften(share, fights)}</span>) : 'Nobody'}</dd>
        </div>
      </dl>
      {advice && <p className="rehearse-advice"><Icon src={uiIcon('speech')} /><span>{advice}</span></p>}
    </>
  )
}

interface Props { name: string; ids: string[]; foes?: Foes; onClose: () => void }

// Changes nothing, costs nothing: the same rules with a sensible hand at the helm
export function DryRunSheet({ name, ids, foes, onClose }: Props) {
  const { result, error, again, skip } = useDryRun(rehearsalFor(ids, foes))
  return (
    <Modal title="Trying it out" onClose={onClose} testId="dry-run">
      <div className="rehearse" onClick={skip}>
        <div className="rehearse-who"><Faces ids={ids} /><div><h3>{name}</h3><p>{foes?.kinds.length ? `Against: ${foes.title}` : 'Against all sorts of foes'}</p></div></div>
        {error ? <ErrorState error={error} onRetry={again} /> : (
          <>
            <div className="rehearse-table" data-rolling={!result}>
              {!result && <span className="rehearse-dice" aria-hidden><i /><i /></span>}
              <Tally result={result} />
            </div>
            <div role="status">{result ? <Outcome result={result} /> : <p>Trying it out. Nothing is at stake.</p>}</div>
            {result && <p className="muted rehearse-note">Played by a sensible hand. Yours may do better.</p>}
            <Button onClick={() => result && again()} aria-disabled={!result || undefined} icon={uiIcon('refresh')} data-testid="dry-run-again">Try again</Button>
          </>
        )}
      </div>
    </Modal>
  )
}
