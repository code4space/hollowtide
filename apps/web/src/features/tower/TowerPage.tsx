import { useState } from 'react'
import type { BattleView, TowerRunView, TowerView } from '@hollowtide/contracts'
import { useGetActiveBattleQuery, useGetPlayerQuery, useGetTowerQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { TEAM_SIZE } from '../../lib/game'
import { Screen } from '../../ui/Screen'
import { ErrorAlert, QueryState } from '../../ui/states'
import { CommandChoice } from '../battle/prepare/CommandChoice'
import { ResumeBattle } from '../battle/ResumeBattle'
import { HeldBoons, Offers } from './Boons'
import { ClimbTeam } from './ClimbTeam'
import { DarkSpire } from './DarkSpire'
import { LeaveRun } from './LeaveRun'
import { NextFloor } from './NextFloor'
import { Climbers, Volunteers } from './Party'
import { Spire } from './Spire'
import { StartSlip } from './StartSlip'
import { useClimb } from './useClimb'
import { Wall } from './Wall'
import './tower.css'

type Climb = ReturnType<typeof useClimb>
interface PartProps { tower: TowerView; actions: Climb; fighting: boolean }

function Run({ tower, run, actions, fighting }: PartProps & { run: TowerRunView }) {
  const { busy } = actions
  const [leaving, setLeaving] = useState(false)
  const picking = run.offers.length > 0

  return (
    <>
      <Spire tower={tower} current={run.next.floor} party={<Climbers team={run.team} boons={run.boons} />} above={picking ? 0.76 : undefined} />
      {picking && (
        <Offers
          offers={run.offers}
          picksLeft={run.picksLeft}
          busy={busy}
          onChoose={(boon) => {
            audio.play('reward')
            void actions.run(actions.choose({ id: run.id, boonId: boon.id }))
          }}
        />
      )}
      <div className="climb-side">
        <NextFloor
          next={run.next}
          picksLeft={run.picksLeft}
          busy={busy}
          fighting={fighting || run.inBattle}
          onClimb={() => {
            audio.play('step')
            void actions.run(actions.climb(run.id))
          }}
        />
        <ClimbTeam team={run.team} rounds={run.rounds} stuck={busy || run.inBattle} onLeave={() => setLeaving(true)} />
      </div>
      <HeldBoons boons={run.boons} />
      {leaving && (
        <LeaveRun
          onClose={() => setLeaving(false)}
          onConfirm={() => {
            setLeaving(false)
            void actions.run(actions.leave(run.id))
          }}
        />
      )}
    </>
  )
}

function Gate({ tower, actions }: Omit<PartProps, 'fighting'>) {
  const loadout = useGetPlayerQuery().data?.loadout ?? []
  const checkpoints = tower.checkpoints.length ? tower.checkpoints : [1]
  const [picked, setPicked] = useState<string[] | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  const team = picked ?? loadout.slice(0, TEAM_SIZE)
  const floor = chosen ?? Math.max(...checkpoints)

  return (
    <>
      <Spire tower={tower} current={floor} party={<Volunteers team={team} />} />
      <div className="climb-side">
        <StartSlip
          checkpoints={checkpoints}
          floor={floor}
          door={tower.doors.find((door) => door.floor === floor)}
          team={team}
          busy={actions.busy}
          onFloor={setChosen}
          onTeam={setPicked}
          onStart={() => {
            audio.play('bell')
            void actions.run(actions.start({ creatureIds: team, floor }))
          }}
        />
        <CommandChoice />
      </div>
    </>
  )
}

function Tower({ tower, battle, onSeasonEnd }: { tower: TowerView; battle: BattleView | null | undefined; onSeasonEnd: () => void }) {
  const actions = useClimb()
  // During a climb the next floor says it
  const waiting = tower.run ? null : battle

  return (
    <div className="climb" data-climbing={Boolean(tower.run)}>
      <Wall tower={tower} onSeasonEnd={onSeasonEnd} />
      {(waiting || Boolean(actions.error)) && (
        <div className="climb-news">
          {waiting && <ResumeBattle mode={waiting.mode} />}
          <ErrorAlert error={actions.error} />
        </div>
      )}
      {tower.run ? <Run tower={tower} run={tower.run} actions={actions} fighting={Boolean(battle)} /> : <Gate tower={tower} actions={actions} />}
    </div>
  )
}

const Fog = () => <p className="sr-only" role="status" data-testid="skeleton">Loading</p>

export default function TowerPage() {
  const query = useGetTowerQuery(undefined, { refetchOnMountOrArgChange: true })
  const active = useGetActiveBattleQuery(undefined, { refetchOnMountOrArgChange: true })
  return (
    <Screen title="The Drowned Spire" testId="screen-tower" scene={null} track="tower">
      {(!query.data || active.isLoading) && <DarkSpire searching={!query.isError} />}
      <QueryState query={query} skeleton={<Fog />}>
        {(tower) => (active.isLoading ? <Fog /> : <Tower tower={tower} battle={active.data?.battle} onSeasonEnd={query.refetch} />)}
      </QueryState>
    </Screen>
  )
}
