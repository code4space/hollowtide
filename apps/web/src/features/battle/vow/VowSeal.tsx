import { useEffect, useState } from 'react'
import type { VowStandView } from '@hollowtide/contracts'
import { useOwnSounds } from '../../../audio/OwnSounds'
import { uiIcon, vowIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import './vow.css'

type State = VowStandView['state']
const STATES: Record<Exclude<State, 'open'>, { word: string; icon: string; news: string }> = {
  kept: { word: 'Kept', icon: 'check', news: 'The vow is kept. Now finish it.' },
  broken: { word: 'Broken', icon: 'close', news: 'The vow is broken. Try again any time.' },
}
const MOST_PIPS = 8
const NEWS_MS = 4200

function Gauge({ gauge: { value, max, label } }: { gauge: NonNullable<VowStandView['gauge']> }) {
  const words = label ? `${label}: ${value} of ${max}` : `${value} of ${max}`
  if (max > MOST_PIPS) return <span className="vow-count" role="img" aria-label={words}>{value}/{max}</span>
  return <span className="boss-gauge" role="img" aria-label={words}>{Array.from({ length: max }, (_, at) => <i key={at} data-full={at < value} />)}</span>
}

// Told the moment it turns, and gone again by itself
function useNews(state: State) {
  const [seen, setSeen] = useState(state)
  const [news, setNews] = useState<Exclude<State, 'open'> | null>(null)
  const sounds = useOwnSounds()
  if (state !== seen) {
    setSeen(state)
    setNews(state === 'open' ? null : state)
  }
  useEffect(() => {
    if (!news) return
    sounds.play(news === 'kept' ? 'vowKept' : 'vowBroken')
    const timer = setTimeout(() => setNews(null), NEWS_MS)
    return () => clearTimeout(timer)
  }, [news, sounds])
  return news
}

export function VowSeal({ vow: { id, name, text, state, gauge } }: { vow: VowStandView }) {
  const news = useNews(state)
  const told = state === 'open' ? null : STATES[state]
  return (
    <section className="vow" data-state={state} aria-label="The vow" data-testid="vow">
      <span className="vow-mark"><Icon src={vowIcon(id)} />{told && <Icon src={uiIcon(told.icon)} size={16} className="vow-stamp" />}</span>
      <span className="vow-text">
        <strong>{name}{gauge && state === 'open' && <Gauge gauge={gauge} />}{told && <em>{told.word}</em>}</strong>
        <small>{text}</small>
      </span>
      <span className="vow-news" role="status">{news && <b key={news} data-testid="vow-news">{STATES[news].news}</b>}</span>
    </section>
  )
}
