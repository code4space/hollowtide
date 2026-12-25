import { useEffect, useState } from 'react'
import type { ArenaMode, BattleView, CreatureView, Role } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetPlayerQuery, useSaveLoadoutMutation } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { Button } from '../../ui/Button'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { CompareSheet } from '../roster/compare/CompareSheet'
import { PickTile } from '../roster/PickTile'
import { RosterBrowser } from '../roster/RosterBrowser'
import { dragOut } from '../roster/team/drag'
import { placeOf, sameTeam } from '../roster/team/lineupState'
import { TeamDock, UndoButton } from '../roster/team/TeamDock'
import { TeamPreview } from '../roster/team/TeamPreview'
import { useFinePointer } from '../roster/team/useFinePointer'
import { useLineup } from '../roster/team/useLineup'
import { useSuggestion } from '../roster/team/useSuggestion'
import { twinIn, useTeam } from '../roster/team/useTeam'
import { useRosterParams } from '../roster/useRosterParams'
import { CommandChoice } from './prepare/CommandChoice'
import { Lineup } from './prepare/Lineup'
import { ModeChoice } from './prepare/ModeChoice'
import { Together } from './prepare/Together'
import { useOffstage } from './prepare/useOffstage'
import { useStart } from './prepare/useStart'
import { ResumeBattle } from './ResumeBattle'
import { WagerConfirm } from './WagerConfirm'
import './prepare/prepare.css'

// Team and roster stand side by side from here on
const ROOMY = '(min-width: 1100px)'

function Prepare({ loadout, activeBattle }: { loadout: string[]; activeBattle: BattleView | null | undefined }) {
  const starting = useStart()
  const [saveLoadout, saving] = useSaveLoadoutMutation()
  const lineup = useLineup(loadout)
  const { team, open, incoming, send, stage, roster } = lineup
  const [mode, setMode] = useState<ArenaMode>('normal')
  const [wager, setWager] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [comparing, setComparing] = useState(false)
  const { update } = useRosterParams()
  const members = useTeam(team)
  const suggestion = useSuggestion(team, send)
  const draggable = useFinePointer()
  const roomy = useMediaQuery(ROOMY)
  const offstage = useOffstage(stage)
  const wagerId = wager && team.includes(wager) ? wager : null
  const highStakes = mode === 'highStakes'
  const leaving = open === null ? undefined : members[open]?.data?.species.name
  const ready = team.length > 0 && (!highStakes || wagerId !== null) && !activeBattle
  const rivals = incoming ? [incoming, ...team].slice(0, 3) : team

  useShortcuts({
    m: { label: 'Change the stakes', run: () => setMode(highStakes ? 'normal' : 'highStakes') },
    c: { label: 'Compare side by side', run: () => { if (rivals.length > 1) setComparing(true) } },
  })

  const seek = (role: Role) => {
    update({ role })
    roster.current?.scrollIntoView?.({ block: 'nearest' })
  }
  function start() {
    setConfirming(false)
    void starting.run({ mode, creatureIds: team, ...(highStakes && wagerId ? { wagerId } : {}) })
  }
  const battle = (testId: string, first = false) => (
    <Button
      tone="red"
      weight={highStakes ? 'normal' : 'primary'}
      size={first ? 'big' : undefined}
      className={first ? 'start' : undefined}
      disabled={!ready || starting.isLoading}
      onClick={() => (highStakes ? setConfirming(true) : start())}
      data-focus-first={first || undefined}
      data-testid={testId}
    >
      {starting.isLoading ? 'Starting...' : 'Battle'}
    </Button>
  )
  const pickTile = (creature: CreatureView) => {
    const newcomer = { id: creature.id, twin: twinIn(members, creature) }
    const place = placeOf(team, creature.id)
    return (
      <PickTile
        creature={creature}
        place={place}
        pressed={place !== null || incoming === creature.id}
        onPick={() => send({ type: 'tile', ...newcomer })}
        onDrag={draggable ? (event) => dragOut(event, newcomer) : undefined}
        peeks
      />
    )
  }

  return (
    <>
      {activeBattle && <ResumeBattle mode={activeBattle.mode} />}
      <div className="prepare">
        <div className="prepare-side">
          <Lineup lineup={lineup} members={members} highStakes={highStakes} wager={wagerId} onWager={setWager}>
            {saving.isSuccess && sameTeam(team, loadout) && <p className="pill" role="status">Team saved.</p>}
            <Button size="small" disabled={team.length === 0 || saving.isLoading} onClick={() => saveLoadout(team)} data-testid="save-team">Save team</Button>
          </Lineup>
          <ErrorAlert error={saving.error} />
          <div className="pixel night prepare-thought">
            <TeamPreview lineup={lineup} members={members} onSeek={seek} />
            <div className="prepare-tools">
              <Button tone="dark" size="small" disabled={suggestion.busy} onClick={() => void suggestion.suggest()} data-testid="suggest-team">{suggestion.busy ? 'Looking...' : 'Suggest a team'}</Button>
              <Button tone="dark" size="small" disabled={rivals.length < 2} onClick={() => setComparing(true)} data-testid="compare-team">Compare</Button>
              <UndoButton lineup={lineup} />
            </div>
          </div>
          <CommandChoice />
          <ModeChoice mode={mode} onChange={setMode} wagerName={members.find(({ id }) => id === wagerId)?.data?.species.name}>
            <ErrorAlert error={starting.error} />
            {battle('start-battle', true)}
          </ModeChoice>
          <Together ids={team} team={members.flatMap(({ data }) => (data ? [data] : []))} onSeek={(element) => update({ element })} />
        </div>

        <div ref={roster} className="prepare-roster">
          {leaving && <p className="lineup-question" role="status">Who takes the place of {leaving}?</p>}
          <RosterBrowser team={team} renderTile={pickTile} />
        </div>
        {!roomy && offstage && (
          <div className="prepare-dock">
            <TeamDock lineup={lineup} members={members} onSeek={seek}>{battle('dock-battle')}</TeamDock>
          </div>
        )}
      </div>
      {comparing && <CompareSheet first={rivals} onClose={() => setComparing(false)} />}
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
