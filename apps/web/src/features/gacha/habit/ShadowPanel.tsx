import type { CSSProperties } from 'react'
import type { GachaState, ShadowView } from '@hollowtide/contracts'
import { errorMessage } from '../../../api/errors'
import { useShortcuts } from '../../../input'
import { portraitOf } from '../../../lib/art'
import { KeyHint } from '../../../ui/KeyCap'
import { TypeBadge } from '../../../ui/TypeBadge'
import { audio } from '../../../audio/AudioManager'
import { RARITY_NAMES } from '../../roster/rarity'
import { MEETING_WORDS } from '../words'

type Shadows = NonNullable<GachaState['shadows']>
interface Props { shadows: Shadows; active: boolean; looked: ShadowView['index'] | null; onLook: (index: ShadowView['index'] | null) => void; onCall: (index: ShadowView['index']) => void; error: unknown }

const SIDES = ['On the left', 'On the right'] as const

// What the water gives away about the two of them. Nothing else can be done before one is called
export function ShadowPanel({ shadows: { tier, options }, active, looked, onLook, onCall, error }: Props) {
  useShortcuts(Object.fromEntries(options.map(({ index }) => [String(index + 1), { label: `Call the one ${SIDES[index].toLowerCase()}`, run: () => onCall(index) }])), { active })
  return (
    <div className="belt shadow-panel" data-testid="shadow-panel">
      {error ? <p className="belt-note" data-bad role="alert">{errorMessage(error)}</p> : null}
      <p className="shadow-ask"><i className="crest" style={{ '--tier': tier } as CSSProperties} aria-hidden /><span><strong>Two shadows, both {RARITY_NAMES[tier].toLowerCase()}.</strong> Only one of them comes up. Which one do you call?</span></p>
      <div className="shadow-cards">
        {options.map(({ index, elements, sprite, meeting, hint }) => (
          <button
            key={index} type="button" className="shadow-card" data-looked={looked === index || undefined} disabled={!active}
            onPointerEnter={() => onLook(index)} onPointerLeave={() => onLook(null)} onFocus={() => onLook(index)} onBlur={() => onLook(null)}
            onClick={() => { audio.play('click'); onCall(index) }} data-focus-first={index === 0 || undefined} aria-keyshortcuts={String(index + 1)} data-testid={`shadow-${index}`}
          >
            <span className="shadow-shape" style={{ '--shape': `url("${portraitOf(sprite)}")` } as CSSProperties} aria-hidden />
            <span className="shadow-words">
              <strong>{SIDES[index]}</strong>
              <span className="shadow-elements">{elements.map((element) => <TypeBadge key={element} element={element} />)}</span>
              <span className="shadow-hint">{hint}</span>
              <span className="shadow-meeting" data-kind={meeting}>{MEETING_WORDS[meeting]}</span>
            </span>
            <KeyHint name={String(index + 1)} />
          </button>
        ))}
      </div>
    </div>
  )
}
