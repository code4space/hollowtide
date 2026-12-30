import { useCallback, useEffect, useRef, useState } from 'react'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetAlmanacPageQuery } from '../../../../api/endpoints'
import { audio } from '../../../../audio/AudioManager'
import { useVoices } from '../../../../audio/useVoices'
import { roleIcon, uiIcon } from '../../../../lib/art'
import { speak } from '../../../../life/calls'
import { Familiar } from '../../../../life/Familiar'
import { Button } from '../../../../ui/Button'
import { Icon } from '../../../../ui/Icon'
import { TypeBadge } from '../../../../ui/TypeBadge'
import { useFeature } from '../../../bond'
import { useSettled } from '../../result/useSettled'
import './companion.css'

// As long as its light takes, companion.css
const SHOW = 2800
const RISES = 900
const SPEAKS = 1700
const NOBODY = () => undefined

// Speaks up once it stands in the light, and whenever it is asked
function useGreeting(form: string, settled: boolean) {
  const [times, setTimes] = useState(0)
  const greet = useCallback(() => {
    speak({ form, call: 'happy', pan: 0, own: false })
    setTimes((before) => before + 1)
  }, [form])
  const isSilent = times === 0
  useEffect(() => {
    if (!isSilent) return
    const timer = setTimeout(greet, settled ? 0 : SPEAKS)
    return () => clearTimeout(timer)
  }, [isSilent, settled, greet])
  return { times, greet }
}

function useEpithet(speciesId: number) {
  const open = useFeature('almanac')
  return useGetAlmanacPageQuery(speciesId, { skip: !open }).data?.entry.epithet
}

// What it dreamt of stays awake, and has the place to itself
export function CompanionStage({ creature: { id, gist, species }, onNext }: { creature: CreatureView; onNext: () => void }) {
  const { name, sprite, elements, role } = species
  const { settled, settle } = useSettled(SHOW)
  const { times, greet } = useGreeting(sprite, settled)
  const epithet = useEpithet(species.id)
  const ways = useRef<HTMLParagraphElement>(null)
  useVoices([sprite])
  useEffect(() => {
    audio.play('unlock', { delay: settled ? 0 : RISES })
    // only once, when the light goes on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // From here on Enter leads onward
  useEffect(() => {
    if (settled) ways.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
  }, [settled])

  return (
    <section className="companion" data-settled={settled} onPointerDown={settled ? undefined : settle} aria-labelledby="companion-name" data-testid="companion">
      <span className="companion-body" onClick={settled ? greet : undefined}>
        <i className="companion-light" />
        <Familiar form={sprite} seed={id} className="creature-sprite" scene={{ place: 'result', outcome: 'won' }} react={times ? { kind: 'win', key: times } : null} onCall={NOBODY} />
      </span>
      <div className="companion-words">
        <p className="companion-over">What it dreamt of stayed awake</p>
        <h1 id="companion-name">{name} <small>joins you</small></h1>
        <div className="companion-about" id="companion-about">
          {epithet && <p className="companion-epithet">{epithet}</p>}
          <p className="companion-kind">{elements.map((element) => <TypeBadge key={element} element={element} />)}<span><Icon src={roleIcon(role)} />{role}</span></p>
          <p>{gist}</p>
        </div>
        <p ref={ways} className="companion-ways">
          <Button tone="dark" size="big" icon={uiIcon('speech')} onClick={greet} data-testid="companion-voice">Hear it</Button>
          <Button weight="primary" size="big" onClick={onNext} aria-describedby="companion-name companion-about" data-focus-first data-testid="companion-next">Go on</Button>
        </p>
      </div>
    </section>
  )
}
