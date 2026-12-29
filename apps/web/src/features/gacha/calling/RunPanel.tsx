import { useEffect, useRef } from 'react'
import { useShortcuts } from '../../../input'
import { iconOf, originIcon, resourceIcon, stanceIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import type { Entry, Run } from './Mate'
import { toldOf, totalOf } from './words'

function Line({ entry }: { entry: Entry }) {
  const { species, grown } = entry.guest!
  return (
    <li data-outcome={entry.outcome}>
      <img src={iconOf(species.sprite)} alt="" width={48} height={48} />
      <span><strong>{species.name}</strong> {grown && <Icon src={originIcon('grown')} label="Grown" />} {toldOf(entry)}</span>
      {entry.offers.length > 0 && <span className="run-used" aria-label={`${entry.offers.length} offers`}>{entry.offers.map(({ charm }, i) => <Icon key={i} src={resourceIcon(charm)} />)}</span>}
    </li>
  )
}

// Newest at the foot, like a ship's log
function Log({ entries }: { entries: Run['entries'] }) {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight }, [entries.length])
  return <ol className="run-log" ref={list} tabIndex={0} aria-label="Who came" data-testid="run-log">{entries.map((entry) => <Line key={entry.id} entry={entry} />)}</ol>
}

interface Props { run: Run; onStop: () => void; onAgain: () => void; onDone: () => void }

// Takes the place of the belt for as long as the first mate calls
export function RunPanel({ run, onStop, onAgain, onDone }: Props) {
  const { state, entries, end } = run
  const running = state === 'running'
  const { searches, bait } = totalOf(run)
  const last = entries.at(-1)
  useShortcuts({ c: { label: 'Stop calling', run: onStop } }, { active: running })
  return (
    <section className="belt run-panel" data-state={state} aria-label="The first mate is calling" data-testid="run-panel">
      <header>
        <Icon src={stanceIcon('mate')} size={32} />
        <p role={end ? 'alert' : undefined} data-testid="run-word">{end ? end.text : running ? 'Calling, one after the other' : 'One moment, the last one is on the way'}</p>
        <dl className="run-total">
          <div><dt>Searches</dt><dd className="num" data-testid="run-searches">{searches}</dd></div>
          {bait && <div><dt>Bait</dt><dd className="num" data-testid="run-bait">{bait}</dd></div>}
        </dl>
      </header>
      {entries.length > 0 ? <Log entries={entries} /> : <p className="run-none">{end ? 'Nobody came.' : 'Listening...'}</p>}
      <p className="sr-only" role="status">{last && `${last.guest!.species.name} ${toldOf(last)}`}</p>
      <footer>
        {end
          ? <>{!end.waiting && <Button key="again" tone="dark" onClick={onAgain} data-testid="run-again">Change the plan</Button>}<Button key="done" weight="primary" onClick={onDone} data-focus-first data-testid="run-done">{end.waiting ? 'My turn' : 'Thank you'}</Button></>
          : <Button key="stop" tone="red" hint="c" disabled={!running} onClick={onStop} data-focus-first data-testid="run-stop">{running ? 'Stop' : 'Stopping...'}</Button>}
      </footer>
    </section>
  )
}
