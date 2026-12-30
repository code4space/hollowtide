import { useEffect, useEffectEvent, useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import type { AffinityRank, Look, MoodId, NatureId } from '@hollowtide/contracts'
import type { ActName, Call } from './acts'
import { speak } from './calls'
import { Living, type LivingOptions } from './living'
import { Portrayal } from './portrayal'
import type { Reactions } from './reactions'
import { borrow } from './sheets'
import type { Scene } from './temper'
import { enrol } from './ticker'
import './familiar.css'

// A new key makes it react once more
export interface Prompt { kind: Reactions; key: string | number }

export interface FamiliarProps {
  form: string
  look?: Look | null
  nature?: NatureId | null
  mood?: MoodId | null
  rank?: AffinityRank | null
  temperament?: string
  // The creature id. Without one, all of a form are alike
  seed?: string
  view?: 'front' | 'back'
  flip?: boolean
  scene?: Partial<Scene>
  react?: Prompt | null
  // Goes on with one act until told otherwise
  hold?: ActName | null
  signs?: boolean
  onCall?: LivingOptions['onCall']
  className?: string
  ref?: Ref<Living | null>
}

const panOf = (element: Element) => {
  const { left, width } = element.getBoundingClientRect()
  return Math.max(-1, Math.min(1, ((left + width / 2) / window.innerWidth) * 2 - 1))
}

// A living creature on a page. Its box is one frame, the drawing may reach beyond it
export function Familiar({ form, look, nature, mood, rank, temperament, seed, view = 'front', flip = false, scene, react, hold = null, signs = true, onCall, className = '', ref }: FamiliarProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const living = useRef<Living | null>(null)
  const { skin = false, accessory = false, voice = false } = look ?? {}
  const { place = 'page', hour, tired, friendLow, outcome } = scene ?? {}

  const call = useEffectEvent((name: Call) => (onCall ? onCall(name) : speak({ form, call: name, pan: panOf(canvas.current!), own: voice })))
  const showsSigns = useEffectEvent(() => signs)
  const prepare = useEffectEvent((one: Living) => {
    one.face((view === 'back') !== flip ? 1 : -1, view === 'back')
    one.hold(hold, true)
  })
  const answer = useEffectEvent(() => { if (react) living.current?.react(react.kind) })
  const born = useEffectEvent((portrayal: Portrayal) => new Living({ form, seed, nature, mood, rank, temperament }, {
    scene: { place, hour, tired, friendLow, outcome }, onCall: (name) => call(name), onSign: (sign, one) => showsSigns() && portrayal.sign(sign, one),
  }))

  useLayoutEffect(() => {
    const board = canvas.current!
    const portrayal = new Portrayal(board)
    const one = born(portrayal)
    prepare(one)
    living.current = one
    const { sheets, giveBack } = borrow(form, { skin, accessory })
    const leave = enrol({
      element: board,
      tick: (dt, calm) => {
        Object.assign(one, { calm, height: sheets.height })
        one.step(dt)
        portrayal.step(dt)
        portrayal.draw(sheets, one.shown)
      },
    })
    return () => {
      leave()
      giveBack()
      living.current = null
    }
  }, [form, seed, skin, accessory])

  useImperativeHandle(ref, () => living.current!)
  useEffect(() => living.current?.be({ nature, mood, rank, temperament }), [nature, mood, rank, temperament])
  useEffect(() => { if (living.current) prepare(living.current) }, [view, flip, hold])
  useEffect(() => living.current?.set({ place, hour, tired, friendLow, outcome }), [place, hour, tired, friendLow, outcome])
  useEffect(() => answer(), [react?.kind, react?.key])

  return (
    <span className={`familiar ${className}`} data-form={form} aria-hidden>
      <canvas ref={canvas} className="familiar-canvas" />
    </span>
  )
}
