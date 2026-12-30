import { useState } from 'react'
import type { CaptainSheet, CommandId } from '@hollowtide/contracts'
import { useGetCaptainQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { captainIcon, commandIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { ErrorAlert, Skeleton } from '../../../ui/states'
import { useFeature } from '../../bond'
import { useCommandChoice } from './useCommandChoice'
import '../deck/resolve.css'
import './commandChoice.css'

type Command = CaptainSheet['commands'][number]
type Choice = ReturnType<typeof useCommandChoice>

const restOf = ({ once, rest }: Command) => (once ? 'Once per battle' : `Rests ${rest} ${rest === 1 ? 'round' : 'rounds'}`)

const Cost = ({ cost }: { cost: number }) => (
  <span className="resolve" role="img" aria-label={`Costs ${cost} Resolve`}>
    {Array.from({ length: cost }, (_, at) => <i key={at} data-lit="true" />)}
  </span>
)

function CommandCard({ command, choice }: { command: Command; choice: Choice }) {
  const { id, name, cost, facts, known, learnedFrom } = command
  const on = choice.chosen.includes(id)
  return (
    <button
      type="button"
      className="slot command-card"
      aria-pressed={known ? on : undefined}
      aria-disabled={!known || undefined}
      data-incoming={choice.incoming === id}
      onClick={() => known && choice.toggle(id)}
      data-testid={`choice-${id}`}
    >
      <Icon src={known ? commandIcon(id) : uiIcon('lock')} size={48} />
      <span className="command-card-text">
        <strong>{name}</strong>
        <span className="command-card-price"><Cost cost={cost} />{restOf(command)}</span>
        <Facts facts={facts} size="small" />
        {!known && <span className="command-card-lesson">Finish {learnedFrom} and its Warden teaches you.</span>}
      </span>
      {on && <Icon src={uiIcon('check')} className="command-card-check" />}
    </button>
  )
}

function Places({ sheet: { slots, commands }, choice: { chosen, incoming, leave } }: { sheet: CaptainSheet; choice: Choice }) {
  return (
    <ol className="command-places" data-asking={incoming !== null} aria-label="Chosen commands">
      {Array.from({ length: slots }, (_, at) => {
        const command = commands.find(({ id }) => id === chosen[at])
        return (
          <li key={at}>
            {command ? (
              <button type="button" className="slot command-place" onClick={() => leave(command.id)} aria-label={incoming ? `Swap ${command.name}` : `Leave ${command.name}`} data-testid={`place-${at + 1}`}>
                <Icon src={commandIcon(command.id)} size={48} />
                <span>{command.name}</span>
              </button>
            ) : <span className="command-place" data-empty="true">Free place</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function ChoiceSheet({ sheet, choice, onClose }: { sheet: CaptainSheet; choice: Choice; onClose: () => void }) {
  const incoming = sheet.commands.find(({ id }) => id === choice.incoming)
  const known = sheet.commands.filter((command) => command.known)
  const unknown = sheet.commands.filter((command) => !command.known)
  return (
    <Modal title="Your commands" onClose={onClose} width="wide" testId="command-sheet">
      <p>You call these out in battle, one each round. They cost Resolve and never end the turn. You start with {sheet.resolve.start} and gain 1 each round.</p>
      <div className="command-top">
        <Places sheet={sheet} choice={choice} />
        <p className="command-note" role="status">{incoming ? <>Which one makes room for <b>{incoming.name}</b>?</> : choice.note || 'Tap a command to take it or leave it.'}</p>
        <ErrorAlert error={choice.error} />
      </div>
      <div className="command-cards">
        {[...known, ...unknown].map((command) => <CommandCard key={command.id} command={command} choice={choice} />)}
      </div>
    </Modal>
  )
}

function Strip({ sheet }: { sheet: CaptainSheet }) {
  const [open, setOpen] = useState(false)
  const choice = useCommandChoice(sheet)
  const nameOf = (id: CommandId) => sheet.commands.find((command) => command.id === id)!.name
  return (
    <>
      <section className="timber command-strip" aria-label="Your commands" data-testid="command-choice">
        <Icon src={captainIcon('horn')} size={32} />
        <h2>Your commands</h2>
        <ul>
          {choice.chosen.map((id) => <li key={id} title={nameOf(id)}><Icon src={commandIcon(id)} label={nameOf(id)} /></li>)}
        </ul>
        <Button size="small" aria-haspopup="dialog" onClick={() => { audio.play('open'); setOpen(true) }} data-testid="change-commands">Change</Button>
      </section>
      {open && <ChoiceSheet sheet={sheet} choice={choice} onClose={() => setOpen(false)} />}
    </>
  )
}

// Stands wherever a team is chosen
export function CommandChoice() {
  const open = useFeature('captain')
  const { data, isError, refetch } = useGetCaptainQuery(undefined, { skip: !open })
  if (!open) return null
  if (data) return <Strip sheet={data} />
  if (isError) return <Button size="small" icon={uiIcon('refresh')} className="command-strip-retry" onClick={() => void refetch()}>Load your commands again</Button>
  return <div className="command-strip-wait"><Skeleton height={56} /></div>
}
