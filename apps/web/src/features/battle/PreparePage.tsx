import { useEffect, useState } from 'react'
import type { ArenaMode, BattleView, CreatureView } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetPlayerQuery, useSaveLoadoutMutation } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { Button } from '../../ui/Button'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { Crew, useLineup } from '../roster/crew'
import { sameTeam } from '../roster/team/lineupState'
import { useTeam } from '../roster/team/useTeam'
import { CommandChoice } from './prepare/CommandChoice'
import { ModeChoice } from './prepare/ModeChoice'
import { useStart } from './prepare/useStart'
import { ResumeBattle } from './ResumeBattle'
import { WagerConfirm } from './WagerConfirm'
import './prepare/prepare.css'

interface WagerProps { creature: CreatureView; chosen: boolean; onChoose: () => void }

// Below the plate of each member, while something is at stake
const Wager = ({ creature: { id, species }, chosen, onChoose }: WagerProps) => (
  species.source === 'mission'
    ? <span className="wager wager-never" data-testid={`promised-${id}`}>Promised, never a wager</span>
    : (
        <label className="wager">
          <input type="radio" name="wager" checked={chosen} onChange={onChoose} data-testid={`wager-${id}`} />
          Wager
        </label>
      )
)

function Prepare({ loadout, activeBattle }: { loadout: string[]; activeBattle: BattleView | null | undefined }) {
  const starting = useStart()
  const [saveLoadout, saving] = useSaveLoadoutMutation()
  const lineup = useLineup(loadout)
  const { team } = lineup
  const members = useTeam(team)
  const [mode, setMode] = useState<ArenaMode>('normal')
  const [wager, setWager] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const highStakes = mode === 'highStakes'
  const isSaved = sameTeam(team, loadout)
  const canSave = team.length > 0 && !saving.isLoading && !isSaved
  const staked = members.find(({ id, data }) => id === wager && data?.species.source !== 'mission')
  const wagerId = staked?.id ?? null

  useShortcuts({ m: { label: 'Change the stakes', run: () => setMode(highStakes ? 'normal' : 'highStakes') } })

  function start() {
    setConfirming(false)
    void starting.run({ mode, creatureIds: team, ...(highStakes && wagerId ? { wagerId } : {}) })
  }

  return (
    <>
      {activeBattle && <ResumeBattle mode={activeBattle.mode} />}
      <Crew
        lineup={lineup}
        hint="Nobody knows who waits in the arena, so be ready for anything."
        look={{
          title: 'Battle deck', danger: highStakes, marked: highStakes ? wagerId : null,
          extra: highStakes ? (creature) => <Wager creature={creature} chosen={wager === creature.id} onChoose={() => setWager(creature.id)} /> : undefined,
        }}
        start={{
          label: 'Battle', busy: starting.isLoading && 'Starting...', testId: 'start-battle', grave: highStakes,
          blocked: activeBattle ? 'Another battle is still going on.' : highStakes && !wagerId && 'Choose whom to wager first.',
          run: () => (highStakes ? setConfirming(true) : start()),
        }}
        tools={
          <>
            {saving.isSuccess && isSaved && <p className="sr-only" role="status">Team saved.</p>}
            <Button size="small" aria-disabled={!canSave} onClick={() => { if (canSave) void saveLoadout(team) }} data-testid="save-team">{isSaved ? 'Saved' : 'Save team'}</Button>
          </>
        }
      >
        <ErrorAlert error={saving.error} />
        <ModeChoice mode={mode} onChange={setMode} wagerName={staked?.data?.species.name}><ErrorAlert error={starting.error} /></ModeChoice>
        <CommandChoice />
      </Crew>
      {confirming && wagerId && <WagerConfirm creatureId={wagerId} onConfirm={start} onClose={() => setConfirming(false)} />}
    </>
  )
}

export default function PreparePage() {
  const player = useGetPlayerQuery()
  const active = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true })
  // fight music ready on arrival
  useEffect(() => audio.prepare('battle'), [])
  return (
    <Screen title="Battle prep" testId="screen-prepare" scene="battle/arena">
      <QueryState query={player}>{(data) => (active.isLoading ? <Skeleton /> : <Prepare loadout={data.loadout} activeBattle={active.data?.battle} />)}</QueryState>
    </Screen>
  )
}
