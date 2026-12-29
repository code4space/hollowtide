import { skipToken } from '@reduxjs/toolkit/query'
import type { TeamReport, WorryView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'
import { uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import type { FilterChange } from '../useRosterParams'
import { useCrew } from './crewContext'
import { listed, shiftIcon } from '../dossier/shiftArt'
import './readiness.css'

export type Seek = (change: FilterChange) => void
const FREE = ['Nobody yet. Bring somebody along.', 'Room for two more.', 'Room for one more.']

function Worry({ worry, onSeek }: { worry: WorryView; onSeek: Seek }) {
  const { name, text, seek } = worry
  const wanted = seek?.role ?? seek?.talent
  return (
    <li data-kind="worry">
      <Icon src={shiftIcon(worry)} />
      <span><b>{name}</b> {text}</span>
      {seek && <button type="button" className="roost-ready-act" onClick={() => onSeek(seek.role ? { role: seek.role } : { talent: seek.talent! })} data-testid={`seek-${wanted}`}>{seek.role ? `Show ${seek.role}` : 'Who can?'}</button>}
    </li>
  )
}

// No worries, but perhaps something is still open
function Sound({ covers }: Pick<TeamReport, 'covers'>) {
  const open = useCrew().foes?.kinds.length ? covers.filter(({ by }) => by.length === 0).map(({ foe }) => foe.join(' and ')) : []
  if (!open.length) return <p className="roost-ready-line"><Icon src={uiIcon('check')} />A sound team. Nothing to worry about.</p>
  return <p className="roost-ready-line"><Icon src={uiIcon('check')} /><span>A sound team, but nobody hits {listed(open)} hard.</span></p>
}

interface Props {
  onSeek: Seek
  // One line for the dock, everything beside the stage
  brief?: boolean
  // Why it cannot begin yet
  blocked?: string | null
}

// What to mind about the team as it stands
export function Readiness({ onSeek, brief = false, blocked }: Props) {
  const { lineup: { team, open, incoming, note, send }, members, scouting: { report, failed, stale }, shape: { shift } } = useCrew()
  const newcomer = useGetCreatureQuery(incoming ?? skipToken).currentData
  const leaving = open === null ? undefined : members[open]
  const worries = report?.worries ?? []
  const shown = brief ? worries.slice(0, 1) : worries
  const list = (
    <ul className="roost-ready-list" data-testid="team-warnings">
      {shown.map((worry) => <Worry key={worry.id} worry={worry} onSeek={onSeek} />)}
      {shown.length < worries.length && <li className="roost-ready-more" aria-label={`and ${worries.length - shown.length} more`}>+{worries.length - shown.length}</li>}
    </ul>
  )
  const line = () => {
    if (incoming) return <p className="roost-ready-line"><span>Who makes room for <b>{newcomer?.species.name ?? 'it'}</b>?</span></p>
    if (leaving) {
      return (
        <p className="roost-ready-line">
          <span>Pick somebody instead of <b>{leaving.data?.species.name ?? 'it'}</b>, or</span>
          <button type="button" className="roost-ready-act" onClick={() => send({ type: 'remove', id: leaving.id })} data-testid="take-out">take it out</button>
        </p>
      )
    }
    if (note) return <p className="roost-ready-line" data-testid="team-note"><Icon src={uiIcon('info')} /><span>{note}</span></p>
    if (blocked) return <p className="roost-ready-line">{blocked}</p>
    if (team.length < TEAM_SIZE) {
      const free = <p className="roost-ready-line">{FREE[team.length]}</p>
      if (!worries.length) return free
      return brief ? list : <>{free}{list}</>
    }
    if (failed) return <p className="roost-ready-line">Could not check how they fit together. You can still go.</p>
    if (!report) return <p className="roost-ready-line">Looking them over...</p>
    if (!worries.length && brief && shift) return <p className="roost-ready-line"><Icon src={uiIcon('check')} /><span>{shift}</span></p>
    if (!worries.length) return <Sound covers={report.covers} />
    return list
  }
  return <div className="roost-ready" data-brief={brief} aria-live={brief ? undefined : 'polite'} aria-busy={stale} data-testid={brief ? 'dock-news' : 'team-preview'}>{line()}</div>
}
