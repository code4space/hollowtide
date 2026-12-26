import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView, DeepRewards } from '@hollowtide/contracts'
import { audio } from '../../../../audio/AudioManager'
import { uiIcon } from '../../../../lib/art'
import { Familiar } from '../../../../life/Familiar'
import { Flag } from '../../../../ui/Flag'
import { Icon } from '../../../../ui/Icon'
import { TypeBadge } from '../../../../ui/TypeBadge'
import './end.css'

const RISES = 900

// What it dreamt of stays awake
function Dream({ creature: { id, species: { name, sprite, elements } }, settled }: { creature: CreatureView; settled: boolean }) {
  useEffect(() => {
    audio.play('unlock', { delay: settled ? 0 : RISES })
    // only once, when the show begins
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <section className="dream" aria-label="The dream" data-testid="dream-joined">
      <i className="dream-glow" aria-hidden />
      <span className="dream-body"><Familiar form={sprite} seed={id} className="creature-sprite" scene={{ place: 'result', outcome: 'won' }} react={{ kind: 'win', key: id }} /></span>
      <div>
        <h2><small>What it dreamt of stayed awake</small> {name} joins you</h2>
        <p>{elements.map((element) => <TypeBadge key={element} element={element} />)}</p>
        <Link className="dream-link" to={`/collection/${id}`}>Say hello</Link>
      </div>
    </section>
  )
}

const Won = ({ sign, over, text }: { sign: ReactNode; over: string; text: string }) => (
  <li className="deep-won">{sign}<span><small>{over}</small> {text}</span></li>
)

const Learned = ({ lines }: { lines: string[] }) => (
  <section className="pixel panel deep-learned" aria-label="What you learned">
    <h2><Icon src={uiIcon('scroll')} /> What you learned</h2>
    <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
  </section>
)

export function SleeperSpoils({ deep, settled }: { deep: DeepRewards; settled: boolean }) {
  const { familiar, title, flag, feats, learned, advice } = deep
  return (
    <>
      {familiar && <Dream creature={familiar} settled={settled} />}
      {advice && (
        <section className="pixel panel deep-advice" aria-label="What hurt most" data-testid="deep-advice">
          <h2><small>What hurt most: <span className="num">{advice.share}%</span> of it all</small> {advice.name}</h2>
          <p>{advice.text}</p>
        </section>
      )}
      {(title || flag || feats.length > 0) && (
        <ul className="deep-haul" aria-label="Won for the first time">
          {title && <Won sign={<Icon src={uiIcon('trophy')} size={48} />} over="New title" text={title} />}
          {flag && <Won sign={<Flag flag={flag} large silent />} over={flag.gilded ? 'Gold thread' : 'New flag'} text={flag.name} />}
          {feats.map((feat) => <Won key={feat} sign={<Icon src={uiIcon('seal')} size={48} />} over="Feat" text={feat} />)}
        </ul>
      )}
      {learned.length > 0 && <Learned lines={learned} />}
    </>
  )
}
