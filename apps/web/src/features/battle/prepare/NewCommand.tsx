import { useEffect, useState } from 'react'
import type { BattleRewards, CaptainSheet, CommandId } from '@hollowtide/contracts'
import { useGetCaptainQuery } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { commandIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { useFeature } from '../../bond'
import { ChoiceSheet } from './CommandChoice'
import { useCommandChoice } from './useCommandChoice'
import './newCommand.css'

const BELL = 1500

function TakeAlong({ id, sheet }: { id: CommandId; sheet: CaptainSheet }) {
  const [open, setOpen] = useState(false)
  const choice = useCommandChoice(sheet)
  const taken = choice.chosen.includes(id)
  function take() {
    // With every place filled, the sheet asks who leaves
    if (!taken && choice.incoming !== id) choice.toggle(id)
    setOpen(true)
  }
  return (
    <>
      <Button size="small" aria-haspopup="dialog" onClick={take} data-testid="take-command">{taken ? 'Your commands' : 'Take it along'}</Button>
      {open && <ChoiceSheet sheet={sheet} choice={choice} onClose={() => setOpen(false)} />}
    </>
  )
}

export function NewCommand({ command: { id, name, description }, settled }: { command: NonNullable<BattleRewards['learned']>; settled: boolean }) {
  const { data } = useGetCaptainQuery(undefined, { skip: !useFeature('captain') })
  useEffect(() => {
    audio.play('unlock', { delay: settled ? 0 : BELL })
    // only once, when the show begins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <section className="timber new-command" aria-label="New command" data-testid="new-command">
      <span className="new-command-seal"><Icon src={commandIcon(id)} size={48} /></span>
      <div className="new-command-text">
        <h2><small>The Warden teaches you</small> {name}</h2>
        <p>{description}.</p>
      </div>
      {data && <TakeAlong id={id} sheet={data} />}
    </section>
  )
}
