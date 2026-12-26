import type { SleeperView } from '@hollowtide/contracts'
import { portraitOf } from '../../../lib/art'
import { Story } from '../../../ui/Story'
import { Loot } from '../Loot'
import { daring, known } from '../sleepers'

// Filled lines, and lines with only a hunch on them
export function Notes({ sleeper }: { sleeper: SleeperView }) {
  return (
    <section className="pixel panel" data-testid="notes">
      <h2>What you know <small>{known(sleeper)} of {sleeper.notes.length}</small></h2>
      <ul className="notes">
        {sleeper.notes.map(({ text, hint }) => <li key={hint} data-empty={text === null}>{text ?? <><span className="sr-only">Not found out yet: </span>{hint}</>}</li>)}
      </ul>
    </section>
  )
}

export function Course({ sleeper: { phases } }: { sleeper: SleeperView }) {
  return (
    <section className="pixel panel">
      <h2>How it goes</h2>
      <ol className="stages">
        {phases.map(({ name, text }, at) => (
          <li key={at} data-unknown={name === '?'}>
            <strong>{name === '?' ? 'And then?' : name}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Feats({ sleeper }: { sleeper: SleeperView }) {
  return (
    <section className="pixel panel" data-testid="feats">
      <h2>Feats <small>{daring(sleeper)} of {sleeper.feats.length}</small></h2>
      <ul className="feat-list">
        {sleeper.feats.map(({ id, name, text, done, reward }) => (
          <li key={id} data-done={done}>
            <i className="feat-mark" aria-hidden />
            <span><strong>{name}{done && <span className="sr-only">, done</span>}</strong>{text}</span>
            <Loot balances={reward} />
          </li>
        ))}
      </ul>
    </section>
  )
}

// Something in there has stayed awake
export function Dream({ sleeper: { name, familiar } }: { sleeper: SleeperView }) {
  const { name: who, sprite, joined } = familiar
  return (
    <section className="pixel night panel dreamer" data-joined={joined} data-testid="dream">
      <img src={sprite ? portraitOf(sprite) : '/deep/dream.png'} alt="" width={sprite ? 144 : 128} height={sprite ? 144 : 128} />
      <div>
        <h2>{joined ? who : 'Something stayed awake'}</h2>
        <p>{joined ? `${who} came up with you, and has no plans to go back.` : `${name} has dreamt the same dream for so long that it got up. Settle ${name} once and it will want to come with you.`}</p>
      </div>
    </section>
  )
}

// Folded once the ending is known
export function Tale({ sleeper: { story, wins } }: { sleeper: SleeperView }) {
  if (!story.length) return null
  if (wins) return <details className="pixel panel tale" data-testid="tale"><summary>Its story</summary><Story lines={story} /></details>
  return <section className="pixel panel"><h2 className="sr-only">Its story</h2><Story lines={story} /></section>
}
