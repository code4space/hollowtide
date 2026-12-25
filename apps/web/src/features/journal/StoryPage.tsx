import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { GoalView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { uiIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { RewardList } from '../../ui/RewardList'
import { printOf, sketchOf } from './journalArt'
import { ClaimButton, Logged, Progress } from './parts'
import type { Claims } from './useClaims'

interface CourseProps { entries: GoalView[]; shown: GoalView; onShow: (id: string) => void }

// Every mark opens its page
function Course({ entries, shown, onShow }: CourseProps) {
  const strip = useRef<HTMLElement>(null)
  useEffect(() => {
    const mark = strip.current?.querySelector<HTMLElement>('[aria-current]')
    if (mark && strip.current) strip.current.scrollLeft = mark.offsetLeft - strip.current.clientWidth / 2
  }, [shown])

  return (
    <nav className="story-course" aria-label="Story so far" ref={strip}>
      <ol>
        {entries.map((entry, i) => (
          <li key={entry.id}>
            <button
              type="button"
              className="story-mark"
              data-state={entry.state}
              aria-current={entry === shown ? 'page' : undefined}
              aria-label={`Entry ${i + 1}, ${entry.title}${entry.state === 'claimed' ? ', logged' : ''}`}
              title={entry.title}
              onClick={() => onShow(entry.id)}
              data-testid={`story-mark-${entry.id}`}
            >
              <span>{i + 1}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function NextStep({ entry, claims }: { entry: GoalView; claims: Claims }) {
  return (
    <div className="story-next">
      <h3 className="type-label">{entry.state === 'ready' ? 'Done, and worth writing down' : 'What to do next'}</h3>
      <Progress goal={entry} />
      <RewardList balances={entry.reward} />
      {entry.titleReward && <span className="log-title-reward">Title: {entry.titleReward}</span>}
      {entry.state === 'ready' ? (
        <ClaimButton goal={entry} claims={claims} first />
      ) : (
        <Link className="btn btn-orange" to="/adventure" data-focus-first data-testid="story-go">
          <Icon src={uiIcon('compass')} />
          To the sea chart
        </Link>
      )}
    </div>
  )
}

export function StoryPage({ goals, claims }: { goals: GoalView[]; claims: Claims }) {
  const open = goals.find(({ state }) => state !== 'claimed') ?? goals.at(-1)!
  // Stays on the entry that was just stamped
  const [chosen, setChosen] = useState(open.id)
  const shown = goals.find(({ id }) => id === chosen) ?? open
  const number = goals.indexOf(shown) + 1
  const { src, place } = sketchOf(shown.id)
  const print = printOf(shown.id)

  function show(id: string) {
    audio.play('page')
    setChosen(id)
  }

  return (
    <>
      <section className="log-page" data-side="left" aria-label="The place">
        <figure className="story-sketch" key={shown.id}>
          <div className="story-picture" style={{ backgroundImage: `url(${src})` }} />
          <figcaption>{place}</figcaption>
        </figure>
        <Course entries={goals} shown={shown} onShow={show} />
        <figure className="story-print">
          <div style={{ backgroundImage: `url(${print.src})` }} />
          <figcaption>{print.name}</figcaption>
        </figure>
      </section>
      <section className="log-page" data-side="right" aria-label="The entry">
        <article className="story-entry" data-testid={`goal-${shown.id}`} data-state={shown.state} key={shown.id}>
          <p className="type-label">Entry {number}</p>
          <h2>{shown.title}</h2>
          <p className="story-text">{shown.text}</p>
          {shown.state === 'claimed' ? (
            <div className="story-done">
              <Logged fresh={claims.fresh.has(shown.id)} />
              <RewardList balances={shown.reward} />
              {shown.titleReward && <span className="log-title-reward">Title: {shown.titleReward}</span>}
              {open !== shown ? (
                <button type="button" className="btn btn-orange" onClick={() => show(open.id)} data-focus-first data-testid="story-turn">
                  <Icon src={uiIcon('arrow')} />
                  Turn the page
                </button>
              ) : <p className="log-blank">The story pages are all written, for now.</p>}
            </div>
          ) : <NextStep entry={shown} claims={claims} />}
        </article>
        <span className="log-leaf" key={`leaf-${shown.id}`} aria-hidden />
      </section>
    </>
  )
}
