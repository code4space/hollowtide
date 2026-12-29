import type { CaptainSheet, CommandId, LineupView } from '@hollowtide/contracts'
import { useGetCaptainQuery, useSaveCommandsMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { commandIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { ErrorAlert } from '../../../ui/states'
import { useFeature } from '../../bond'

type Suited = LineupView['commands']

// What suits the plan comes first, the rest stays as it was
export function carriedWith(suited: Suited, { commands, slots }: CaptainSheet): CommandId[] {
  const known = commands.filter((command) => command.known).map(({ id }) => id)
  const chosen = commands.filter((command) => command.chosen).map(({ id }) => id)
  return [...new Set([...suited.map(({ id }) => id).filter((id) => known.includes(id)), ...chosen])].slice(0, slots)
}

export function Equip({ commands: suited }: { commands: Suited }) {
  const open = useFeature('captain')
  const { data: sheet } = useGetCaptainQuery(undefined, { skip: !open })
  const [save, saving] = useSaveCommandsMutation()
  const infoOf = (id: CommandId) => sheet?.commands.find((command) => command.id === id)
  const usable = suited.filter(({ id }) => infoOf(id)?.known)
  const ready = usable.length > 0 && usable.every(({ id }) => infoOf(id)?.chosen)

  async function carry() {
    if (!sheet || saving.isLoading) return
    const { error } = await save({ commandIds: carriedWith(suited, sheet) })
    if (!error) audio.play('teamIn')
  }
  return (
    <div className="plan-equip">
      <ul>
        {suited.map(({ id, name, why }) => {
          const info = infoOf(id)
          return (
            <li key={id} data-known={info?.known ?? true}>
              <Icon src={commandIcon(id)} size={48} />
              <span><b>{name}</b> {why}{info && !info.known && <small><Icon src={uiIcon('lock')} size={16} />Finish {info.learnedFrom} to learn it.</small>}</span>
            </li>
          )
        })}
      </ul>
      {!open && <p className="muted">You will learn to call commands a little later.</p>}
      {usable.length > 0 && (ready
        ? <p className="plan-ready" role="status"><Icon src={uiIcon('check')} />You carry them already.</p>
        : <Button onClick={() => void carry()} aria-disabled={saving.isLoading} data-testid="equip">{usable.length === 1 ? 'Carry it' : 'Carry these'}</Button>)}
      <ErrorAlert error={saving.error} />
    </div>
  )
}
