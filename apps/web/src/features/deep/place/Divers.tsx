import { useSearchParams } from 'react-router-dom'
import type { DeepView, SleeperView } from '@hollowtide/contracts'
import { useGetActiveBattleQuery } from '../../../api/endpoints'
import { SegmentedControl } from '../../../ui/SegmentedControl'
import { ErrorAlert } from '../../../ui/states'
import { CommandChoice } from '../../battle/prepare/CommandChoice'
import { ResumeBattle } from '../../battle/ResumeBattle'
import { Crew, useLineup } from '../../roster/crew'
import { Loot } from '../Loot'
import { restlessHere, type Dive } from '../sleepers'
import { useDive } from '../useDive'
import './divers.css'

interface Props { deep: DeepView; sleeper: SleeperView; dive: Dive; loadout: string[] }

// Which depth, and what waits there
function Goal({ deep, sleeper, dive }: Omit<Props, 'loadout'>) {
  const [, setParams] = useSearchParams()
  const restless = restlessHere(deep, sleeper.id)
  const depths = sleeper.depths.filter(({ state }) => state !== 'locked')
  const options = [
    ...(restless && !restless.done ? [{ value: 'restless', label: restless.twist.name, testId: 'dive-restless' }] : []),
    ...depths.map(({ depth, name }) => ({ value: String(depth), label: name, testId: `dive-${depth}` })),
  ]
  const chosen = depths.find(({ depth }) => depth === dive)
  const reward = chosen ? (chosen.state === 'beaten' ? chosen.again : chosen.reward) : restless?.reward ?? {}
  return (
    <section className="pixel night panel dive-goal">
      <h2>How deep</h2>
      <SegmentedControl label="How deep" hideLabel options={options} value={String(dive)} onChange={(wanted) => setParams((now) => new URLSearchParams([...now].filter(([name]) => name !== 'dive').concat([['dive', wanted]])), { replace: true })} />
      {chosen ? <p>Level {chosen.level}. {chosen.state === 'beaten' ? 'You have been here before.' : 'Nobody has settled it here yet.'}</p> : restless && <p><strong>{restless.twist.name}.</strong> {restless.twist.text}</p>}
      <Loot balances={reward} />
    </section>
  )
}

// What the others came back up with
function Briefing({ sleeper: { notes, phases } }: { sleeper: SleeperView }) {
  const learned = notes.flatMap(({ text }) => text ?? [])
  return (
    <section className="pixel panel dive-brief">
      <h2>{learned.length ? 'Remember' : 'Before you go'}</h2>
      <ul className="notes">
        {(learned.length ? learned : [phases[0]!.text]).map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  )
}

export function Divers({ deep, sleeper, dive, loadout }: Props) {
  const lineup = useLineup(loadout)
  const { run, isLoading, error } = useDive()
  const battle = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true }).data?.battle
  const restless = dive === 'restless' ? restlessHere(deep, sleeper.id) : null
  const depth = restless?.depth ?? (dive as Exclude<Dive, 'restless'>)
  const level = sleeper.depths.find((view) => view.depth === depth)!.level

  return (
    <>
      {battle && <ResumeBattle mode={battle.mode} />}
      <Crew
        lineup={lineup}
        foes={{ title: sleeper.name, kinds: [sleeper.elements], level, note: `One Sleeper, level ${level}. Watch what it raises: every heavy blow has an answer.` }}
        hint="Lose, and you are pulled back up. Nobody is lost, and what you learned stays."
        look={{ title: 'Divers', scene: 'battle/undertow' }}
        start={{
          label: 'Dive', busy: isLoading && 'Diving...', testId: 'dive', blocked: battle ? 'Another battle is still going on.' : false,
          run: () => void run({ sleeperId: sleeper.id, depth, creatureIds: lineup.team, ...(restless ? { restless: true } : {}) }),
        }}
      >
        <ErrorAlert error={error} />
        <Goal deep={deep} sleeper={sleeper} dive={dive} />
        <Briefing sleeper={sleeper} />
        <CommandChoice />
      </Crew>
    </>
  )
}
