import { useState, type CSSProperties } from 'react'
import { elementIcon } from '../../../../lib/art'
import { foesOf, isRaised, lookOf, poseOf } from '../figure'
import { marksOn } from '../marks'
import { showOf } from '../registry'
import type { PropsOnStage } from '../types'
import { GOES_ON, GOES_OUT, giantOf, lanternsOf, type Lantern } from './lamps'
import { LullNight } from './LullNight'
import { useStep } from './useStep'
import './lull.css'

type Hung = ReturnType<typeof lanternsOf>
const NOTES = [0, 1, 2]
const MOUTH = 34

// Nobody can stand on water, but a leaf will do
function Leaves({ battle, places }: PropsOnStage) {
  return battle.units.filter(({ side }) => side === 0).map(({ id }) => {
    const { body } = places[id]!
    return <i key={id} className="lull-leaf" style={{ left: body.x + body.w / 2, top: body.y + body.h }} />
  })
}

// Light in the air and on the water, a flash for a new one and smoke for the last
function Light({ lantern: { spot, x, y }, isLit, late, water, was, pose }: { lantern: Lantern; isLit: boolean; late: number; water: number; was: boolean; pose: string }) {
  const at = { '--x': `${x}px`, '--y': `${y}px`, '--late': `${late}ms` } as CSSProperties
  if (!isLit) return was ? <i key={`${spot} out`} className="lull-puff" style={at} /> : null
  return (
    <span className="lull-light" data-way={pose === 'lights' ? 'comes' : pose === 'sleep' && late > 0 ? 'goes' : undefined} style={at}>
      <i className="lull-halo" />
      <i className="lull-gleam" style={{ top: water - y }} />
      <i className="lull-flare" />
      {pose === 'sleep' && late > 0 && <i className="lull-puff" />}
    </span>
  )
}

function Lights({ hung: { pose, lit, lanterns }, water }: { hung: Hung; water: number }) {
  const [last, setLast] = useState({ now: lit.length, before: 0 })
  if (last.now !== lit.length) setLast({ now: lit.length, before: last.now })
  return lanterns.map((lantern) => {
    const n = lit.indexOf(lantern.spot)
    const late = pose === 'lights' ? (n + 1) * GOES_ON : pose === 'sleep' && n > 0 ? (lit.length - n) * GOES_OUT : 0
    return <Light key={`${lantern.spot} ${n >= 0}`} lantern={lantern} isLit={n >= 0} late={late} water={water} was={Number(lantern.spot.slice(-1)) < last.before} pose={pose} />
  })
}

// The tune one of you put into its head
const heardBy = ({ units }: PropsOnStage['battle'], text: string) =>
  units.filter(({ side }) => side === 0).flatMap(({ skills }) => skills).find(({ name }) => text.endsWith(`: ${name}`))

function Dream({ battle, frame, places, scale, wide, eyes }: PropsOnStage & { eyes: Hung['eyes'] }) {
  const [lead, dream] = foesOf(battle)
  if (!dream || dream.away || dream.hp <= 0 || lead!.hp <= 0) return null
  const { body } = places[dream.id]!
  const text = marksOn(battle, dream.id).find(({ icon }) => icon === 'bubble')?.text ?? ''
  const skill = heardBy(battle, text)
  const [from, to] = [eyes.reduce((left, eye) => (eye.x < left.x ? eye : left), eyes[0] ?? { x: body.x, y: body.y }), { x: body.x + body.w * 0.8, y: body.y + body.h * 0.2 }]
  const speaks = frame?.action?.unit === dream.id
  return (
    <>
      <i className="lull-mist" style={{ left: body.x + body.w / 2, top: body.y + body.h }} />
      {[0.22, 0.48, 0.74].map((share, i) => <i key={share} className="lull-thought" style={{ left: from.x + (to.x - from.x) * share, top: from.y + (to.y - from.y) * share - 6 * scale, scale: 1 - i * 0.2, animationDelay: `${i * -420}ms` }} />)}
      {!speaks && (
        <span className="lull-bubble" key={skill?.id ?? 'none'} data-turned={!wide || undefined} style={{ left: body.x + (wide ? 4 * scale : body.w - 4 * scale), top: body.y + 12 * scale }}>
          {skill ? <img src={elementIcon(skill.element ?? dream.elements[0]!)} alt="" /> : <b>?</b>}
        </span>
      )}
    </>
  )
}

export function LullProps(props: PropsOnStage) {
  const { battle, frame, places, scale, wide, still } = props
  const [lead] = foesOf(battle)
  const home = places[lead!.id]!
  const show = showOf(battle)!
  const giant = giantOf(show)
  const look = lookOf(battle, lead!, wide, frame)
  const pose = poseOf(show, giant, look, frame)
  const step = useStep(giant.poses[pose]!, pose, still)
  const hung = lanternsOf(show, { look, pose, step, home })
  const [left, right] = hung.eyes
  const sings = !still && battle.winner === null && !isRaised(lead!) && ['idle', 'sing', 'greets'].includes(hung.pose)
  return (
    <div className="lull-props" data-phase={battle.boss?.phase} data-still={still || undefined} style={{ '--s': `${scale}px` } as CSSProperties} aria-hidden>
      <Leaves {...props} />
      <Lights hung={hung} water={home.feet + 6 * scale} />
      <Dream {...props} eyes={hung.eyes} />
      {sings && left && right && NOTES.map((n) => <i key={n} className="lull-note" data-note={n} style={{ left: (left.x + right.x) / 2, top: (left.y + right.y) / 2 + MOUTH * scale }} />)}
      <LullNight {...props} hung={hung} />
    </div>
  )
}
