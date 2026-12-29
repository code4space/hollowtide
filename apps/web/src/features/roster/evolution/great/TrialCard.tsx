import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView, TrialView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../../../api/endpoints'
import { audio } from '../../../../audio/AudioManager'
import { useStamp } from '../../../../audio/useStamp'
import { emblemOf, uiIcon, vowIcon } from '../../../../lib/art'
import { TEAM_SIZE } from '../../../../lib/game'
import { Button } from '../../../../ui/Button'
import { Icon } from '../../../../ui/Icon'
import { Medal } from '../../../../ui/Medal'
import { ErrorAlert } from '../../../../ui/states'
import { TypeList } from '../../../../ui/TypeBadge'
import { isAway } from '../../creature/away'
import { CrewSheet } from '../../crew'
import { listed } from '../../dossier/shiftArt'
import { useTeam } from '../../team/useTeam'
import { Companions } from './Companions'
import { useTrial } from './useTrial'
import { strongAgainst, triesText, warningOf } from './trialWords'
import './trialCard.css'

interface Props { creature: CreatureView; speciesId: number; trial: TrialView }

// As long as the seal falls
const STAMPED = 160

const withLeader = (id: string, others: readonly string[]) => [id, ...others.filter((other) => other !== id)].slice(0, TEAM_SIZE)

function Going({ creature, speciesId, trial }: Props) {
  const loadout = useGetPlayerQuery().data?.loadout
  const [chosen, setChosen] = useState<string[] | null>(null)
  const [choosing, setChoosing] = useState(false)
  const { run, isLoading, error, busyElsewhere } = useTrial(creature.id)
  const ids = withLeader(creature.id, chosen ?? loadout ?? [])
  const invited = useTeam(ids.slice(1)).flatMap(({ data }) => data ?? []).filter(({ species }) => chosen !== null || species.id !== creature.species.id)
  const party = [creature, ...invited.filter((friend) => !isAway(friend))]
  const busy = invited.filter(isAway).map(({ species }) => species.name)
  const away = isAway(creature)
  const warning = warningOf(party.map(({ level }) => level), trial)

  function go() {
    audio.play('stillWater')
    void run({ targetSpeciesId: speciesId, creatureIds: party.map(({ id }) => id) })
  }
  return (
    <div className="evo-trial-going">
      <Companions party={party} trial={trial} onChoose={() => setChoosing(true)} />
      {busy.length > 0 && <p className="evo-trial-warning" data-testid="trial-busy"><Icon src={emblemOf('mill')} />{listed(busy)} {busy.length === 1 ? 'is' : 'are'} at the mill and cannot come.</p>}
      {warning && <p className="evo-trial-warning" data-testid="trial-warning"><Icon src={uiIcon('info')} />{warning}</p>}
      <div className="evo-trial-go">
        <Button weight={away ? undefined : 'primary'} aria-disabled={away || isLoading || undefined} onClick={() => { if (!away && !isLoading) go() }} data-testid="start-trial">
          {away ? 'It is at the mill' : isLoading ? 'The water goes still...' : 'Step to the water'}
        </Button>
        <p>{away ? 'Call it home first, then it can meet its reflection.' : 'It costs nothing, and you can try as often as you like.'}</p>
      </div>
      {busyElsewhere
        ? <p className="evo-trial-warning" role="alert">Another fight is still open. <Link to="/battle">Finish that one first.</Link></p>
        : <ErrorAlert error={error} />}
      {choosing && (
        <CrewSheet
          title="Who comes along?"
          team={party.map(({ id }) => id)}
          foes={{ title: trial.name, kinds: trial.foes.elements.map((element) => [element]), level: trial.level }}
          hint={`${creature.species.name} has to be there. Two friends may come with it.`}
          onDone={(team) => setChosen(withLeader(creature.id, team))}
          onClose={() => setChoosing(false)}
        />
      )}
    </div>
  )
}

// Who waits in the water, the promise to keep, and who goes there
export function TrialCard({ creature, speciesId, trial }: Props) {
  const { name, text, vow, level, foes: { elements, count, quirks }, passed, opensWith } = trial
  const [alone, answers] = [count === 1, strongAgainst(elements)]
  useStamp(passed, STAMPED)
  return (
    <section className="evo-trial" data-passed={passed} aria-labelledby={`trial-${speciesId}`} data-testid="trial">
      <header>
        <p className="evo-trial-tag">The Reflection</p>
        <h3 id={`trial-${speciesId}`}>{name}</h3>
        <p className="evo-trial-story">{text}</p>
      </header>
      {passed && <p className="evo-trial-seal" data-testid="trial-passed"><Icon src={uiIcon('waxSeal')} size={72} /><span><b>Passed</b>The two of you have seen each other. Nothing is left to prove.</span></p>}
      <div className="evo-vow">
        <Icon src={vowIcon(vow.id)} size={48} />
        <div>
          <small>{passed ? 'The vow you kept' : 'Winning is not enough. Keep this vow:'}</small>
          <h4>{vow.name}</h4>
          <p>{vow.text}.</p>
        </div>
      </div>
      {!passed && (
        <>
          <div className="evo-trial-foe">
            <Medal value={level} label={`The reflection is level ${level}`} />
            <p>{!alone ? `Its reflection comes with ${count === 2 ? 'one other' : `${count - 1} others`}.` : 'Its reflection comes alone, and grown strong.'} {triesText(trial)}</p>
            <TypeList elements={elements} label={alone ? 'It is' : 'They are'} />
            {answers.length > 0 && <TypeList elements={answers} label={alone ? 'It fears' : 'They fear'} />}
          </div>
          {quirks?.map(({ id, name: quirk, answer }) => <p key={id} className="evo-trial-quirk"><b>{quirk}.</b> {answer}</p>)}
          {opensWith
            ? <p className="evo-trial-closed" data-testid="trial-closed"><Icon src={uiIcon('lock')} />The water is not still yet. {opensWith}.</p>
            : <Going creature={creature} speciesId={speciesId} trial={trial} />}
        </>
      )}
    </section>
  )
}
