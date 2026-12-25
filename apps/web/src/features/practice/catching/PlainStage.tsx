import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Touch } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import type { SoundName } from '../../../audio/names'
import { Familiar } from '../../../life/Familiar'
import { drawRings, FIELD } from './drawRings'
import { judge, type StageProps } from './rings'

const AFTER = 700
const WORDS: Record<Touch, string> = { perfect: 'Perfect', good: 'Good', missed: 'Missed', startled: 'That was a false one', ignored: 'Well spotted' }
const SOUNDS: Record<Touch, SoundName> = { perfect: 'ringPerfect', good: 'ringGood', missed: 'ringMiss', startled: 'ringStartle', ignored: 'tick' }

// A plain approach, for as long as the shore brings none of its own
export function PlainStage({ rings, sprite, nature, onDone }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const began = useRef(0)
  const touches = useRef<number[]>([])
  const [said, setSaid] = useState<{ index: number; verdict: Touch } | null>(null)
  const last = rings.at(-1)!
  const done = useEffectEvent(() => onDone(touches.current, judge(rings, touches.current)))

  const tell = (index: number, verdict: Touch) => {
    audio.play(SOUNDS[verdict])
    setSaid({ index, verdict })
  }
  const pass = useEffectEvent((index: number) => {
    const verdict = judge(rings, touches.current)[index]!
    if (verdict === 'missed' || verdict === 'ignored') tell(index, verdict)
  })

  useEffect(() => {
    began.current = performance.now()
    touches.current = []
    let [frame, passed] = [0, 0]
    const step = () => {
      const now = performance.now() - began.current
      const ring = rings[passed]
      if (ring && now > ring.meets + ring.good) pass(passed++)
      if (canvas.current) drawRings(canvas.current, rings, now)
      if (now > last.meets + last.good + AFTER) return done()
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [rings, last])

  function touch() {
    const before = judge(rings, touches.current)
    touches.current = [...touches.current, performance.now() - began.current]
    const after = judge(rings, touches.current)
    const index = after.findIndex((verdict, at) => verdict !== before[at])
    if (index >= 0) tell(index, after[index]!)
  }

  return (
    <div className="plain-stage">
      <Familiar form={sprite} nature={nature} seed="approach" react={said && said.verdict !== 'ignored' ? { kind: said.verdict === 'startled' ? 'startled' : said.verdict === 'missed' ? 'bored' : 'liked', key: said.index } : null} />
      <canvas ref={canvas} width={FIELD} height={FIELD} aria-hidden />
      {said && <strong key={said.index} className="plain-stage-word" data-verdict={said.verdict} role="status">{WORDS[said.verdict]}</strong>}
      <button
        type="button"
        className="plain-stage-pad"
        aria-label="Touch when the ring meets the glow"
        data-focus-first
        onPointerDown={touch}
        onKeyDown={(event) => {
          if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
          event.preventDefault()
          touch()
        }}
        data-testid="approach-pad"
      />
    </div>
  )
}
