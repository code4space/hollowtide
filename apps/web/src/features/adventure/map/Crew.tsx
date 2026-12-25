import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { ExpeditionMemberView } from '@hollowtide/contracts'
import { useGetCreatureQuery } from '../../../api/endpoints'
import type { Shown } from '../../../life/body'
import { F } from '../../../life/frames'
import { Living } from '../../../life/living'
import { enrol } from '../../../life/ticker'
import { whoIs } from '../../../life/who'

// Four small pictures: two breaths, a crouch, a hop
const [BREATH, CROUCH, HOP] = [[0, 1], 2, 3] as const
const LOW = new Set<number>([F.windup, F.rest, F.asleep, F.inhale, F.sad, F.hurt, F.walk[0]])
const HIGH = new Set<number>([F.cast, F.joy, F.strike, F.walk[2], F.walk[3], F.moveHigh])
const SMALL = 0.36
const RUNS_FROM = 90

const pictureOf = (frame: number) => (LOW.has(frame) ? CROUCH : HIGH.has(frame) ? HOP : BREATH[frame > 2 && frame < 6 ? 1 : 0])

function paint({ style }: HTMLElement, { frame, dx, lift, lean, wide, tall, thin, flip }: Shown) {
  const steps = (value: number) => `calc(${Math.round(value * SMALL)} * var(--u))`
  style.backgroundPositionX = `calc(${pictureOf(frame) * -28} * var(--u))`
  style.transform = `translate(${steps(dx)}, ${steps(-lift)}) skewX(${(-lean).toFixed(3)}rad) scale(${((flip ? -1 : 1) * wide * thin).toFixed(2)}, ${tall.toFixed(2)})`
}

interface Props {
  member: ExpeditionMemberView
  // Pixels of the map each second, 0 while it stands
  speed: number
  style: CSSProperties
}

export function Crew({ member: { creatureId, sprite, health }, speed, style }: Props) {
  const art = useRef<HTMLSpanElement>(null)
  const living = useRef<Living | null>(null)
  const pace = useRef(speed)
  const { data } = useGetCreatureQuery(creatureId)
  const fainted = health === 0
  useEffect(() => { pace.current = speed }, [speed])

  useLayoutEffect(() => {
    const [one, element] = [new Living({ form: sprite, seed: creatureId }, { scene: { place: 'friend' } }), art.current!]
    living.current = one
    return enrol({
      element,
      tick: (dt, calm) => {
        one.calm = calm
        const pixels = pace.current / SMALL
        if (pixels && one.mayWalk()) one.travel(pixels * dt, pixels > RUNS_FROM ? 'run' : 'walk')
        paint(element, one.step(dt))
      },
    })
  }, [sprite, creatureId])

  useEffect(() => { if (data) living.current?.be(whoIs(data)) }, [data, sprite, creatureId])
  useEffect(() => living.current?.hold(fainted ? 'fallen' : null, true), [fainted, sprite, creatureId])

  return (
    <span className="crew" data-fainted={fainted} style={style}>
      <span ref={art} className="crew-art" style={{ backgroundImage: `url(/chart/crew/${sprite}.png)` }} />
    </span>
  )
}
