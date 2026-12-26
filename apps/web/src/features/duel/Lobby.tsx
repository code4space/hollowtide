import { useEffect, useState } from 'react'
import type { DuelLobbyView } from '@hollowtide/contracts'
import { useGetPlayerQuery } from '../../api/endpoints'
import { useAppSelector } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { TEAM_SIZE } from '../../lib/game'
import { ErrorAlert } from '../../ui/states'
import { CommandChoice } from '../battle/prepare/CommandChoice'
import { BellPlate } from './BellPlate'
import { isRunning } from './duelSlice'
import { FriendsBoard } from './FriendsBoard'
import { HouseRules } from './HouseRules'
import { moodOf } from './mood'
import { RedCorner } from './RedCorner'
import { RivalSign } from './RivalSign'
import type { Ring } from './scene/Ring'
import { useDuelLobby } from './useDuelLobby'
import { useTeam } from './useTeam'
import { WordSlip } from './WordSlip'

interface Props {
  lobby: DuelLobbyView
  heardAt: number
  onStale: () => void
  ring: Ring | null
  // Narrow windows show the bell first
  tall: boolean
}

export function Lobby({ lobby, heardAt, onStale, ring, tall }: Props) {
  const loadout = useGetPlayerQuery().data?.loadout ?? []
  const { line, view } = useAppSelector((state) => state.duel)
  const actions = useDuelLobby()
  const [picked, setPicked] = useState<string[] | null>(null)
  const team = picked ?? loadout.slice(0, TEAM_SIZE)
  const members = useTeam(team)
  const running = isRunning(view)
  const ready = line === 'open' && !running && team.length === TEAM_SIZE && !actions.busy
  const mood = moodOf(lobby, running)
  const fielded = members.flatMap((member) => member?.sprite ?? []).join()
  const rivals = running ? view.battle.units.filter(({ side }) => side === 1).map(({ sprite }) => sprite).join() : ''

  useEffect(() => ring?.field(fielded ? fielded.split(',') : []), [ring, fielded])
  useEffect(() => ring?.expect(mood, rivals ? rivals.split(',') : []), [ring, mood, rivals])

  function callRival() {
    audio.play('bell')
    ring?.ring()
    void actions.run(actions.search({ creatureIds: team }))
  }
  const searching = lobby.searching !== null
  useShortcuts({
    g: searching
      ? { label: 'Stop looking', run: () => void actions.run(actions.stopSearch()) }
      : { label: 'Find a rival', run: () => { if (ready) callRival() } },
  })

  const props = { lobby, heardAt, ready, team, actions, onStale }
  const bell = <BellPlate key="bell" {...props} onRing={callRival} />
  const word = <div key="word" className="quay-papers"><CommandChoice /><WordSlip {...props} /><HouseRules lobby={lobby} /></div>
  return (
    <>
      <RedCorner team={team} members={members} level={lobby.level} onChange={setPicked} />
      <button type="button" className="bell-press" tabIndex={-1} aria-hidden disabled={!ready || searching} onClick={callRival} />
      <RivalSign {...props} />
      <div className="quay">
        <ErrorAlert error={actions.error} />
        {tall ? [bell, word] : [word, bell]}
        <FriendsBoard ready={ready} team={team} actions={actions} />
      </div>
    </>
  )
}
