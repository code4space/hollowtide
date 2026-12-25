import type { GoalKind, GoalView, JournalView } from '@hollowtide/contracts'
import { TeamWishes, useFeature } from '../bond'
import { Bare, Knots } from './parts'
import { urgentFirst } from './goals'
import { senderOf } from './journalArt'
import { Note } from './Note'
import { TimeLeft } from './TimeLeft'
import type { Claims } from './useClaims'

interface Props { goals: GoalView[]; claims: Claims }

export function RequestsPage({ goals, claims }: Props) {
  return (
    <ul className="log-notes" data-kind="side">
      {urgentFirst(goals).map((goal, i) => <Note key={goal.id} goal={goal} index={i} claims={claims} sender={senderOf(goal.id)} />)}
    </ul>
  )
}

const ROWS: { kind: GoalKind; title: string; until: string; empty: string; ends: 'dailyEndsAt' | 'weeklyEndsAt' }[] = [
  { kind: 'daily', title: 'Today', until: 'New errands in', empty: 'No errands today. Come back after the reset.', ends: 'dailyEndsAt' },
  { kind: 'weekly', title: 'This week', until: 'New week in', empty: 'No long errands this week.', ends: 'weeklyEndsAt' },
]

const Wishes = () => (
  <section className="errand-row" aria-labelledby="errands-wishes">
    <header className="errand-head"><h2 id="errands-wishes" className="sign">Your team</h2></header>
    <div className="pixel errand-wishes"><TeamWishes /></div>
  </section>
)

export function ErrandsPage({ goals, claims, journal, onReset }: Props & { journal: JournalView; onReset: () => void }) {
  const wishing = useFeature('bonds')
  const rows = ROWS.map(({ kind, title, until, empty, ends }, row) => {
    const jobs = goals.filter((goal) => goal.kind === kind)
    const done = jobs.filter(({ state }) => state !== 'active').length
    return (
      <section key={kind} className="errand-row" aria-labelledby={`errands-${kind}`}>
        <header className="errand-head">
          <h2 id={`errands-${kind}`} className="sign">{title}</h2>
          {jobs.length > 0 && <Knots label={`${title}, finished`} done={done} of={jobs.length} />}
          <TimeLeft label={until} endsAt={journal[ends]} onEnd={onReset} />
        </header>
        {jobs.length ? (
          <ul className="log-notes">
            {jobs.map((goal, i) => <Note key={goal.id} goal={goal} index={i + row * 2} claims={claims} />)}
          </ul>
        ) : <Bare text={empty} testId={kind === 'daily' ? 'empty-state' : 'empty-week'} />}
      </section>
    )
  })
  return <>{rows}{wishing && <Wishes />}</>
}
