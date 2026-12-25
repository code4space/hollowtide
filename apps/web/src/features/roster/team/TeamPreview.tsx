import { useEffect } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView, Role } from '@hollowtide/contracts'
import { useGetCreatureQuery, useGetTeamQuery } from '../../../api/endpoints'
import { uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { changeBetween, placeFor, powerOf, warningsOf } from './insight'
import { seat } from './lineupState'
import { endPeek, usePeek } from './peek'
import type { Lineup } from './useLineup'
import { twinIn, type Member } from './useTeam'
import './preview.css'

interface Props {
  lineup: Pick<Lineup, 'team' | 'open' | 'incoming' | 'note' | 'send'>
  members: Member[]
  onSeek: (role: Role) => void
  // Asks who makes room, where no stage does
  asks?: boolean
}

interface Plan { team: string[]; joins?: CreatureView; leaves?: CreatureView }

function usePlan({ team, open, incoming }: Props['lineup'], members: Member[]): Plan | null {
  const { creature: peeked, place: aimed } = usePeek()
  const newcomer = useGetCreatureQuery(incoming ?? skipToken).currentData
  const known = members.flatMap(({ data }) => data ?? [])
  const joins = newcomer ?? peeked
  if (!joins || known.length < team.length) return null
  const trading = open !== null && open < team.length && team[open] !== joins.id
  if (team.includes(joins.id) && !trading) return { team: team.filter((id) => id !== joins.id), leaves: joins }
  const place = (incoming ? aimed : open) ?? placeFor(known, joins)
  const next = seat(team, place, { id: joins.id, twin: twinIn(members, joins) })
  return { team: next, joins, leaves: known.find(({ id }) => !next.includes(id)) }
}

const signed = (value: number) => (value > 0 ? `+${value}` : `\u2212${Math.abs(value)}`)
const List = ({ kind, names }: { kind: 'gained' | 'lost'; names: string[] }) => names.map((name) => (
  <li key={name} data-kind={kind}><span className="sr-only">{kind === 'gained' ? 'Gains' : 'Loses'}</span> {name}</li>
))

interface PlanLineProps {
  plan: Plan
  team: string[]
  members: Member[]
  // Waits for the player to name a place
  asking: boolean
}

function PlanLine({ plan: { team: next, joins, leaves }, team, members, asking }: PlanLineProps) {
  const known = members.flatMap(({ data }) => data ?? [])
  const after = next.flatMap((id) => (id === joins?.id ? joins : known.find((member) => member.id === id)) ?? [])
  const before = useGetTeamQuery(team.length > 1 ? team : skipToken).currentData
  const then = useGetTeamQuery(next.length > 1 ? next : skipToken)
  const waiting = next.length > 1 && !then.currentData && !then.isError
  const { gained, lost } = waiting ? { gained: [], lost: [] } : changeBetween(team.length > 1 ? before : undefined, then.currentData)
  const power = powerOf(after) - powerOf(known)
  const worries = warningsOf(after).filter(({ id }) => !warningsOf(known).some((old) => old.id === id))
  const solved = warningsOf(known).filter(({ id }) => !warningsOf(after).some((left) => left.id === id))
  return (
    <>
      <p className="roost-preview-head">
        {asking && joins ? <span>Who makes room for <b>{joins.species.name}</b>?</span> : joins ? <><b>{joins.species.name}</b> {leaves ? <>for {leaves.species.name}</> : team.includes(joins.id) ? 'trades places' : 'joins'}</> : <><b>{leaves?.species.name}</b> goes home</>}
        {power !== 0 && <span className="roost-preview-power" data-kind={power > 0 ? 'gained' : 'lost'}>{signed(power)} power</span>}
      </p>
      <ul className="roost-preview-list" aria-busy={waiting}>
        {asking && leaves && <li>For {leaves.species.name}:</li>}
        <List kind="gained" names={gained} />
        <List kind="lost" names={lost} />
        {worries.map(({ id, text }) => <li key={id} data-kind="worry">{text}</li>)}
        {solved.map(({ id, text }) => <li key={id} data-kind="solved">Solves: {text.split('.')[0]}</li>)}
        {!waiting && gained.length + lost.length + worries.length + solved.length === 0 && <li data-kind="same">Fits as well as before</li>}
      </ul>
    </>
  )
}

// One strip of steady height: what a pick would change, or what to mind
export function TeamPreview({ lineup, members, onSeek, asks = false }: Props) {
  const plan = usePlan(lineup, members)
  // A tile that is gone never tells that it lost the focus
  useEffect(() => endPeek, [])
  const { team, open, incoming, note, send } = lineup
  const known = members.flatMap(({ data }) => data ?? [])
  const warnings = warningsOf(known)
  const leaving = open === null ? undefined : members[open]
  const quiet = !plan && !leaving && !note && warnings.length === 0 && team.length === TEAM_SIZE
  return (
    <div className="roost-preview" data-planning={plan !== null} data-quiet={quiet} aria-live="polite" data-testid="team-preview">
      {plan ? <PlanLine plan={plan} team={team} members={members} asking={asks && incoming !== null} /> : leaving ? (
        <p className="roost-preview-head">
          <span>Pick somebody instead of <b>{leaving.data?.species.name ?? 'it'}</b>, or</span>
          <button type="button" className="roost-preview-act" onClick={() => send({ type: 'remove', id: leaving.id })} data-testid="take-out">take it out</button>
        </p>
      ) : note ? <p className="roost-preview-note" data-testid="team-note"><Icon src={uiIcon('info')} /><span>{note}</span></p> : (
        <ul className="roost-preview-list" data-testid="team-warnings">
          {warnings.map(({ id, text, seek }) => (
            <li key={id} data-kind="worry">
              {text}
              {seek && <button type="button" className="roost-preview-act" onClick={() => onSeek(seek)} data-testid={`seek-${seek}`}>Show {seek}</button>}
            </li>
          ))}
          {warnings.length === 0 && team.length === TEAM_SIZE && !incoming && <li data-kind="same">A sound team. Nothing to worry about.</li>}
          {team.length > 0 && team.length < TEAM_SIZE && <li data-kind="same">Room for {team.length === 2 ? 'one' : 'two'} more.</li>}
          {team.length === 0 && <li data-kind="same">Tap a Familiar to bring it along.</li>}
        </ul>
      )}
    </div>
  )
}
