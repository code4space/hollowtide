import { useId, useState } from 'react'
import type { CreatureView, MillView, PlayerView, ProgramId, ProgramView, ShiftForecast } from '@hollowtide/contracts'
import { useGetForecastQuery, useStartShiftMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, programIcon, treasureIcon, uiIcon } from '../../../lib/art'
import { whoIs } from '../../../life/who'
import { Button } from '../../../ui/Button'
import { CreatureSprite } from '../../../ui/CreatureSprite'
import { pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { ErrorAlert, ErrorState, Skeleton } from '../../../ui/states'
import { bestOf, candidatesFor, type Candidate } from '../candidates'
import type { Kept } from '../keeping'
import { CrewPicker } from '../parts/CrewPicker'
import type { useHousehold } from '../useHousehold'
import { ceilingWords, expWords, hoursWords, levelWords, PURPOSES, STAY_HOME, TOO_FEW } from '../words'

interface Props {
  mill: MillView
  player: PlayerView
  household: ReturnType<typeof useHousehold>
  kept: Kept
  onKeep: (change: Partial<Kept>) => void
  onSent: (creature: CreatureView) => void
  onClose: () => void
}

// Who goes, to do what, and for how long
export function SendSheet({ mill, player, household, kept, onKeep, onSent, onClose }: Props) {
  const running = mill.programs.filter(({ open }) => open)
  const [programId, setProgram] = useState<ProgramId>((running.find(({ id }) => id === kept.program) ?? running[0]!).id)
  const [hours, setHours] = useState(kept.hours)
  const [asked, setAsked] = useState<string | null>(null)
  const [start, sending] = useStartShiftMutation()
  const program = mill.programs.find(({ id }) => id === programId)!
  const candidates = candidatesFor(programId, household, program.wanted)
  const going = candidates.find(({ creature, reason }) => creature.id === asked && !reason) ?? bestOf(candidates)
  const tooFew = player.creatureCount - mill.workers.length <= STAY_HOME
  const stays = program.hours.includes(hours) ? hours : program.hours.at(-1)!

  async function send() {
    if (!going) return
    const sent = await start({ creatureId: going.creature.id, program: programId, hours: stays })
    if (sent.error) return
    onKeep({ program: programId, hours: stays })
    audio.play('teamIn')
    onSent(going.creature)
  }

  return (
    <Modal title="Who goes to work?" onClose={onClose} width="wide" testId="mill-send">
      {household.error ? <ErrorState error={household.error} onRetry={household.refetch} /> : household.isLoading ? <Skeleton height={180} count={2} /> : (
        <div className="mill-send">
          <div className="mill-send-plan">
            <Programs programs={mill.programs} value={programId} onChange={setProgram} />
            {going && !tooFew && <Outcome key={programId} going={going} program={program} hours={stays} onHours={setHours} />}
            {!going && !tooFew && <p className="mill-hint">Nobody can go just now. Those who are out will be back.</p>}
            {tooFew && <p className="mill-hint" data-testid="mill-too-few">{TOO_FEW}</p>}
            <ErrorAlert error={sending.error} />
            <Button weight="primary" size="big" disabled={!going || tooFew || sending.isLoading} onClick={() => void send()} data-testid="mill-send-off">
              {sending.isLoading ? 'Off it goes...' : going ? `Send ${going.creature.species.name}` : 'Send'}
            </Button>
          </div>
          <CrewPicker label="Who goes" candidates={candidates} chosen={going?.creature.id ?? null} onChoose={(id) => { pressed(); setAsked(id) }} />
        </div>
      )}
    </Modal>
  )
}

function Programs({ programs, value, onChange }: { programs: readonly ProgramView[]; value: ProgramId; onChange: (id: ProgramId) => void }) {
  const name = useId()
  return (
    <fieldset className="mill-programs">
      <legend className="sr-only">What to do</legend>
      {programs.map(({ id, name: title, open, opensWith, wanted }) => (
        <label key={id} className="slot" data-on={id === value} data-shut={!open || undefined}>
          <input type="radio" name={name} className="sr-only" checked={id === value} disabled={!open} onChange={() => { pressed(); onChange(id) }} data-testid={`mill-program-${id}`} />
          <Icon src={programIcon(id)} size={48} />
          <strong>{title}</strong>
          <small>{open ? PURPOSES[id] : opensWith}</small>
          {open && wanted && <span className="mill-wanted" title="Wanted today: half as much again"><Icon src={elementIcon(wanted)} label={`${wanted} is wanted today`} /></span>}
          {!open && <span className="mill-wanted"><Icon src={uiIcon('lock')} /></span>}
        </label>
      ))}
    </fieldset>
  )
}

interface OutcomeProps { going: Candidate; program: ProgramView; hours: number; onHours: (hours: number) => void }

// What it would come home with, before anybody leaves
function Outcome({ going, program, hours, onHours }: OutcomeProps) {
  const { creature } = going
  const name = useId()
  const forecast = useGetForecastQuery({ creatureId: creature.id, program: program.id }, { refetchOnMountOrArgChange: true })
  const choices = forecast.currentData
  const picked = choices?.find((choice) => choice.hours === hours)
  const wanted = program.wanted !== null && creature.species.elements.includes(program.wanted)
  return (
    <section className="mill-outcome" aria-label="What it brings">
      <div className="mill-outcome-who">
        <CreatureSprite sprite={creature.species.sprite} view="front" className="mill-figure" {...whoIs(creature)} />
        <div className="mill-says" aria-live="polite">
          <p><strong>{creature.species.name}</strong> <span className="num">Lv.{creature.level}</span></p>
          <p>{program.text}</p>
          {picked?.capped && picked.exp > 0 && <p className="mill-news" data-testid="mill-ceiling">{ceilingWords(creature, going.teacher, picked.levelTo)}</p>}
          {wanted && <p className="mill-good"><Icon src={elementIcon(program.wanted!)} /> Just who they are looking for today: half as much again.</p>}
          {going.inTeam && <p className="mill-news">It leaves your team while it is away.</p>}
        </div>
      </div>
      {forecast.isError && !choices && <ErrorAlert error={forecast.error} />}
      <fieldset className="mill-hours">
        <legend className="sr-only">For how long</legend>
        {program.hours.map((length) => (
          <label key={length} className="slot" data-on={length === hours}>
            <input type="radio" name={name} className="sr-only" checked={length === hours} onChange={() => { pressed(); onHours(length) }} data-testid={`mill-hours-${length}`} />
            <strong>{hoursWords(length)}</strong>
            <Gains creature={creature} program={program.id} forecast={choices?.find((choice) => choice.hours === length)} />
          </label>
        ))}
      </fieldset>
    </section>
  )
}

function Gains({ creature, program, forecast }: { creature: CreatureView; program: ProgramId; forecast?: ShiftForecast }) {
  if (!forecast) return <span className="mill-gains" aria-busy>...</span>
  return (
    <span className="mill-gains">
      {program === 'songs' && <span className="mill-echo"><Icon src={treasureIcon('echoes')} /> 1 echo</span>}
      {(program !== 'errands' || forecast.exp > 0) && <span className="num">{expWords(forecast)}</span>}
      {forecast.exp > 0 && <span>{levelWords(creature.level, forecast.levelTo)}</span>}
      {program === 'errands' && <span>{forecast.also}</span>}
    </span>
  )
}
