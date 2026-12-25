import { useEffect, useState } from 'react'
import type { ArenaMode, BattleView } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetPlayerQuery, useSaveLoadoutMutation } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { Button } from '../../ui/Button'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { TileFace } from '../roster/CreatureTile'
import { RosterBrowser } from '../roster/RosterBrowser'
import { tileLabel } from '../roster/tileLabel'
import { useRosterParams } from '../roster/useRosterParams'
import { CommandChoice } from './prepare/CommandChoice'
import { Lineup } from './prepare/Lineup'
import { ModeChoice } from './prepare/ModeChoice'
import { Together } from './prepare/Together'
import { useLineup } from './prepare/useLineup'
import { useStart } from './prepare/useStart'
import { useTeam } from './prepare/useTeam'
import { ResumeBattle } from './ResumeBattle'
import { WagerConfirm } from './WagerConfirm'
import './prepare/prepare.css'

function Prepare({ loadout, activeBattle }: { loadout: string[]; activeBattle: BattleView | null | undefined }) {
  const starting = useStart()
  const [saveLoadout, saving] = useSaveLoadoutMutation()
  const lineup = useLineup(loadout)
  const { team, open, incoming, send, stage, roster } = lineup
  const [mode, setMode] = useState<ArenaMode>('normal')
  const [wager, setWager] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const { update } = useRosterParams()
  const members = useTeam(team)
  const wagerId = wager && team.includes(wager) ? wager : null
  const highStakes = mode === 'highStakes'
  const leaving = open === null ? undefined : members[open]?.data?.species.name
  const ready = team.length > 0 && (!highStakes || wagerId !== null) && !activeBattle

  const press = (index: number) => () => { if (index < team.length) send({ type: 'berth', index }) }
  useShortcuts({
    1: { label: 'Swap the first', run: press(0) },
    2: { label: 'Swap the second', run: press(1) },
    3: { label: 'Swap the third', run: press(2) },
    m: { label: 'Change the stakes', run: () => setMode(highStakes ? 'normal' : 'highStakes') },
  })

  function start() {
    setConfirming(false)
    void starting.run({ mode, creatureIds: team, ...(highStakes && wagerId ? { wagerId } : {}) })
  }

  return (
    <>
      {activeBattle && <ResumeBattle mode={activeBattle.mode} />}
      <div className="prepare">
        <Lineup ref={stage} team={team} open={open} incoming={incoming} members={members} highStakes={highStakes} wager={wagerId} onWager={setWager} send={send}>
          {saving.isSuccess && <p className="pill" role="status">Team saved.</p>}
          <Button size="small" disabled={team.length === 0 || saving.isLoading} onClick={() => saveLoadout(team)} data-testid="save-team">
            Save team
          </Button>
        </Lineup>
        <ErrorAlert error={saving.error} />
        <CommandChoice />
        <ModeChoice mode={mode} onChange={setMode} wagerName={members.find(({ id }) => id === wagerId)?.data?.species.name}>
          <ErrorAlert error={starting.error} />
          <Button
            tone="red"
            weight={highStakes ? 'normal' : 'primary'}
            size="big"
            className="start"
            disabled={!ready || starting.isLoading}
            onClick={() => (highStakes ? setConfirming(true) : start())}
            data-focus-first
            data-testid="start-battle"
          >
            {starting.isLoading ? 'Starting...' : 'Battle'}
          </Button>
        </ModeChoice>
        <Together ids={team} team={members.flatMap(({ data }) => (data ? [data] : []))} onSeek={(element) => update({ element })} />
      </div>

      <div ref={roster} className="prepare-roster">
        {leaving && <p className="lineup-question" role="status">Who takes the place of {leaving}?</p>}
        <RosterBrowser
          renderTile={(creature) => (
            <button
              type="button"
              className="tile"
              data-tier={creature.species.tier}
              aria-pressed={team.includes(creature.id) || incoming === creature.id}
              aria-label={tileLabel(creature)}
              onClick={() => send({ type: 'tile', id: creature.id })}
              data-testid="pick-tile"
            >
              <TileFace creature={creature} />
            </button>
          )}
        />
      </div>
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
