import { useEffect, type CSSProperties } from 'react'
import type { DuplicateView, MasteryView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { masteryIcon, treasureIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { PLATE } from '../show/cues'

// Seconds after the news until the first echo arrives, and between two of them
const FIRST = 0.35
const APART = 0.28

// How far the next name of the family is, from the last one
export function wayTo({ earned, next, gifts }: Pick<MasteryView, 'earned' | 'next' | 'gifts'>): number {
  if (next === null) return 1
  const from = gifts.reduce((most, { at }) => (at <= earned ? Math.max(most, at) : most), 0)
  return (earned - from) / (next - from)
}
const echoWord = (count: number) => (count === 1 ? 'echo' : 'echoes')

function leftOf({ earned, next, gifts }: MasteryView): string {
  if (next === null) return 'The crest is complete, so they are yours to spend.'
  const then = gifts.find(({ at }) => at === next)
  return `${next - earned}\u00a0more to ${then ? then.name : 'the next one'}.`
}

// Every meeting rings on in the whole family
export function FamilyCrest({ name, tier, duplicate: { echoes, mastery, rankUp } }: { name: string; tier: number; duplicate: DuplicateView }) {
  const news = PLATE.gems + tier * PLATE.apart + PLATE.news
  useEffect(() => {
    const voices = Array.from({ length: Math.min(echoes, 3) }, (_, i) => audio.play('starSet', { delay: (news + FIRST + i * APART) * 1000, pitch: 1 + i * 0.25, level: 0.7 }))
    if (rankUp) voices.push(audio.play('affinity', { delay: (news + FIRST + echoes * APART) * 1000 }))
    return () => voices.forEach((voice) => voice.stop())
  }, [echoes, rankUp, news])
  return (
    <section className="family-crest" data-rank-up={rankUp ? true : undefined} style={{ '--way': rankUp ? 1 : wayTo(mastery), '--first': `${FIRST}s`, '--every': `${APART}s`, '--count': echoes } as CSSProperties} aria-label="The crest of its family" data-testid="family-crest">
      <span className="crest-seal" aria-hidden>
        <img src={masteryIcon(mastery.rank)} alt="" width={48} height={48} />
        {Array.from({ length: Math.min(echoes, 3) }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties}><Icon src={treasureIcon('echoes')} /></i>)}
      </span>
      <div>
        <p><strong>{echoes} {echoWord(echoes)}</strong> ring into the crest of {name}&apos;s family. {!rankUp && leftOf(mastery)}</p>
        <span className="crest-way" aria-hidden />
        {rankUp && <p className="crest-gift" data-testid="rank-up"><strong>{rankUp.name}</strong> {rankUp.text}.</p>}
      </div>
    </section>
  )
}
