import { useEffect, useRef } from 'react'
import { statIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { STAT_NAMES } from '../creature/temperament'
import type { gainsOf, News } from './news'

const TAGS: Record<News['fate'], string> = { new: 'New', grown: 'Grown' }

interface Props { gains: ReturnType<typeof gainsOf>; news: News[]; shown: number }

// The first line is what the body gained, then every gift
export function NewsList({ gains, news, shown }: Props) {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const newest = list.current?.lastElementChild
    if (shown > 1) newest?.scrollIntoView?.({ block: 'nearest' })
  }, [shown])

  if (!shown) return null
  return (
    <ul ref={list} className="evo-rite-news" aria-label="What changed">
      <li className="pixel night evo-rite-gains">
        {gains.map(({ stat, before, after, gain }) => (
          <span key={stat}>
            <Icon src={statIcon(stat)} label={STAT_NAMES[stat]} />
            <span className="num"><i>{before}</i><i aria-hidden>&#8594;</i><span className="sr-only"> to </span><b>{after}</b></span>
            <small className="num" data-gain={gain < 0 ? 'less' : 'more'}>{gain < 0 ? `\u2212${-gain}` : `+${gain}`}</small>
          </span>
        ))}
      </li>
      {news.slice(0, shown - 1).map(({ id, kind, fate, name, text }) => (
        <li key={id} className="pixel night" data-fate={fate} data-testid={`news-${id}`}>
          <p className="evo-rite-kind">{kind}<b>{TAGS[fate]}</b></p>
          <h3>{name}</h3>
          <p>{text}{text.endsWith('.') ? '' : '.'}</p>
        </li>
      ))}
    </ul>
  )
}
