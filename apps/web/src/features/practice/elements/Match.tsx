import { useEffect, useRef, useState } from 'react'
import type { Element } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { BEATS, beatenBy, capital, effectOf, factorOf, type Effect } from '../../../lib/elements'
import { elementIcon } from '../../../lib/art'
import { animate } from '../../../lib/motion'
import { Familiar } from '../../../life/Familiar'
import type { Prompt } from '../../../life/Familiar'
import { FACES, WHEEL } from './faces'

// The same blow every time, only the target changes
const BLOW = 40
const WORDS: Record<Effect, { title: string; text: (attack: string, target: string) => string }> = {
  weak: { title: 'A soft spot', text: (attack, target) => `${attack} beats ${target}. Half as much again, and a shield off.` },
  normal: { title: 'Nothing special', text: (attack, target) => `${attack} and ${target} do not care about each other.` },
  resist: { title: 'Shrugged off', text: (attack, target) => `${target} beats ${attack}. A third of the blow is lost.` },
}
const SOUNDS = { weak: 'weak', normal: 'hit', resist: 'resist' } as const
const EFFECTS: readonly Effect[] = ['weak', 'normal', 'resist']

function targetsFor(attack: Element): Record<Effect, Element> {
  const indifferent = WHEEL.find((other) => other !== attack && effectOf(attack, [other]) === 'normal')!
  return { weak: BEATS[attack][0], normal: indifferent, resist: beatenBy(attack)[0]! }
}

const LUNGE = [{ transform: 'none' }, { transform: 'translateX(-8px)', offset: 0.25 }, { transform: 'translateX(34px)', offset: 0.45 }, { transform: 'none' }]

export function Match({ attack }: { attack: Element }) {
  const [effect, setEffect] = useState<Effect>('weak')
  const [blow, setBlow] = useState(0)
  const attacker = useRef<HTMLSpanElement>(null)
  const targets = targetsFor(attack)
  const target = targets[effect]
  const { title, text } = WORDS[effect]
  const damage = Math.round(BLOW * factorOf(attack, [target]))
  const hurt: Prompt | null = blow ? { kind: 'hurt', key: blow } : null

  function strike(next: Effect) {
    setEffect(next)
    setBlow((count) => count + 1)
  }
  useEffect(() => {
    if (!blow) return
    audio.play(SOUNDS[effect])
    void animate(attacker.current, LUNGE, { duration: 320, easing: 'steps(8)' })
    // Every blow, also the same one again
  }, [blow, effect])

  return (
    <section className="match" aria-label="Try it">
      <div className="match-ring">
        <figure>
          <span ref={attacker}><Familiar key={attack} form={FACES[attack].form} seed="wheel-attacker" /></span>
          <figcaption><img src={elementIcon(attack)} alt="" width={16} height={16} /> {FACES[attack].name}</figcaption>
        </figure>
        <figure data-side="target">
          <span><Familiar key={target} form={FACES[target].form} seed="wheel-target" flip react={hurt} /></span>
          {blow > 0 && <strong key={blow} className="match-number" data-effect={effect}>{damage}</strong>}
          <figcaption><img src={elementIcon(target)} alt="" width={16} height={16} /> {FACES[target].name}</figcaption>
        </figure>
      </div>
      <p className="match-words" role="status">{blow ? <><b>{title}: {damage}{effect !== 'normal' && ` instead of ${BLOW}`}.</b> {text(capital(attack), capital(target))}</> : `A blow of ${BLOW}, three times. Whom should ${FACES[attack].name} hit?`}</p>
      <div className="match-targets" role="group" aria-label="Whom to hit">
        {EFFECTS.map((one) => (
          <button key={one} type="button" className="slot" aria-pressed={blow > 0 && one === effect} onClick={() => strike(one)} data-testid={`match-${one}`}>
            <img src={elementIcon(targets[one])} alt="" width={24} height={24} />
            {FACES[targets[one]].name}
          </button>
        ))}
      </div>
    </section>
  )
}
