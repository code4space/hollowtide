import { useState, type CSSProperties } from 'react'
import type { GoalTopic, GoalView } from '@hollowtide/contracts'
import { Button } from '../../ui/Button'
import { RewardList } from '../../ui/RewardList'
import { metalOf, readyOnes, TOPICS } from './goals'
import { STAMP_COUNT, stampColumn } from './journalArt'
import { ClaimButton, Logged, Progress } from './parts'
import type { Claims } from './useClaims'

const ROWS = { Bronze: 1, Silver: 2, Gold: 3 }
const stepsWon = ({ step, state }: GoalView) => (step ? step.at - (state === 'claimed' ? 0 : 1) : Number(state === 'claimed'))
const gradeAt = (goal: GoalView, at: number) => (at > 0 ? metalOf(at, goal.step?.of ?? 1) : null)

function Stamp({ goal, at, large = false, fresh = false }: { goal: GoalView; at: number; large?: boolean; fresh?: boolean }) {
  const grade = gradeAt(goal, at)
  const style = { '--column': stampColumn(goal), '--row': grade ? ROWS[grade] : 0, '--columns': STAMP_COUNT } as CSSProperties
  return <span className="stamp-art" data-large={large} data-grade={grade} data-fresh={fresh} style={style} aria-hidden />
}

const wordsFor = (goal: GoalView) => {
  const won = gradeAt(goal, stepsWon(goal))
  const step = goal.step ? `, step ${goal.step.at} of ${goal.step.of}` : ''
  return `${goal.title}, ${won ? `${won.toLowerCase()} stamp` : 'no stamp yet'}${step}${goal.state === 'ready' ? ', ready to claim' : ''}`
}

function Detail({ goal, claims }: { goal: GoalView; claims: Claims }) {
  const { title, text, state, step, topic, reward, titleReward } = goal
  const next = step?.at ?? 1
  return (
    <article className="stamp-detail" data-state={state} key={goal.id}>
      <div className="stamp-steps" role="img" aria-label={step ? `Step ${step.at} of ${step.of}, ${metalOf(step.at, step.of)} stamp` : undefined}>
        {Array.from({ length: step?.of ?? 1 }, (_, i) => (
          <Stamp key={i} goal={goal} at={i < stepsWon(goal) || (i === next - 1 && state === 'ready') ? i + 1 : 0} large={i === next - 1} />
        ))}
      </div>
      <div className="stamp-words">
        <p className="type-label">{TOPICS[topic]}</p>
        <h2>{title}</h2>
        <p className="stamp-text">{text}</p>
      </div>
      <div className="stamp-terms">
        {state !== 'claimed' && <Progress goal={goal} />}
        <RewardList balances={reward} />
        {titleReward && <span className="log-title-reward">Title: {titleReward}</span>}
        {state === 'ready' && <ClaimButton goal={goal} claims={claims} />}
        {state === 'claimed' && <Logged fresh={claims.fresh.has(goal.id)} />}
      </div>
    </article>
  )
}

// A claimed ladder shows its next step
const ladderOf = (id: string) => id.replace(/-\d+$/, '')

export function StampsPage({ goals, claims }: { goals: GoalView[]; claims: Claims }) {
  const [topic, setTopic] = useState<GoalTopic | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const shown = topic ? goals.filter((goal) => goal.topic === topic) : goals
  const picked = shown.find(({ id }) => ladderOf(id) === chosen) ?? readyOnes(shown)[0] ?? shown[0]

  return (
    <>
      <section className="log-page stamp-album" data-side="left" aria-label="Stamps">
        <div className="stamp-topics" role="group" aria-label="Topic">
          {([null, ...Object.keys(TOPICS)] as (GoalTopic | null)[]).map((each) => (
            <button key={each ?? 'all'} type="button" className="stamp-topic" aria-pressed={topic === each} onClick={() => setTopic(each)} data-testid={`topic-${each ?? 'all'}`}>
              {each ? TOPICS[each] : 'All'}
            </button>
          ))}
        </div>
        {shown.length ? (
          <ul className="stamp-grid">
            {shown.map((goal) => (
              <li key={ladderOf(goal.id)}>
                <button
                  type="button"
                  className="stamp-place"
                  aria-pressed={goal === picked}
                  aria-label={wordsFor(goal)}
                  data-state={goal.state}
                  onClick={() => setChosen(ladderOf(goal.id))}
                  data-testid={`goal-${goal.id}`}
                >
                  <Stamp goal={goal} at={stepsWon(goal)} fresh={claims.fresh.has(`${ladderOf(goal.id)}-${stepsWon(goal)}`)} />
                  <span className="stamp-name">{goal.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="log-blank" data-testid="empty-state">Nothing under this topic yet.</p>}
      </section>
      <section className="log-page stamp-slip" data-side="right" aria-label="Chosen stamp" aria-live="polite">
        {picked ? <Detail goal={picked} claims={claims} /> : <Button onClick={() => setTopic(null)}>Show all</Button>}
      </section>
    </>
  )
}
