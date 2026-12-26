import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CreatureView } from '@hollowtide/contracts'
import { useVoices } from '../../../audio/useVoices'
import { pressed } from '../../../ui/feel'
import { CreatureSprite } from '../../../ui/CreatureSprite'
import { habitOf } from '../crew/habits'
import type { CrewPlace } from '../crew/useCrew'
import { whoIs } from '../../../life/who'
import type { Member } from '../crew/live'
import type { Spare, Stage } from '../scene/stage'
import { useWorldTime } from '../scene/useStage'
import './crew.css'

// Drawn pixels a finger or pointer can reach
const [REACH_X, REACH_Y] = [68, 78]
const [TAG_HALF, TAG_HIGH] = [104, 98]

// Somebody stands right behind the label
const isTaken = (stage: Stage, { x, y }: Spare) => stage.crew.kin.some((kin) => Math.abs(kin.x - x) < REACH_X / 2 && kin.y > y - REACH_Y && kin.y < y + REACH_Y)

interface Props { stage: Stage | null; failed: boolean; crew: CrewPlace[]; empty: number; spareTo: string }

export function CrewLayer({ stage, failed, crew, empty, spareTo }: Props) {
  const spots = useRef(new Map<string, HTMLElement>())
  const [doing, setDoing] = useState<Record<string, string>>({})
  const [spares, setSpares] = useState<readonly (Spare & { taken: boolean })[]>([])
  const [chosen, setChosen] = useState<string | null>(null)
  const here = crew.flatMap(({ creature }) => (creature ? [creature] : []))
  useVoices(here.map(({ species, bond }) => ({ form: species.sprite, own: bond.look.voice })))
  // As text, so only real news counts
  const wanted = JSON.stringify(here.map((creature): Member => ({ id: creature.id, sprite: creature.species.sprite, habit: habitOf(creature.species.sprite, creature.temperament.id), who: whoIs(creature) })))
  const ready = here.length === crew.filter(({ lost }) => !lost).length

  useEffect(() => {
    if (!stage || !ready) return
    void stage.invite(JSON.parse(wanted) as Member[], empty)
  }, [stage, ready, wanted, empty])

  const follow = useCallback((now: Stage) => {
    for (const kin of now.crew.kin) {
      const spot = spots.current.get(kin.id)
      if (!spot) continue
      const [x, y] = now.toPage(kin.x, kin.y - kin.z)
      const room = now.camera.width * now.camera.scale
      spot.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
      spot.style.setProperty('--nudge', `${Math.round(Math.max(TAG_HALF - x, Math.min(0, room - TAG_HALF - x)))}px`)
      spot.style.setProperty('--rise', `${Math.round(Math.max(0, y + TAG_HIGH - now.floorEnd))}px`)
      spot.style.zIndex = String(Math.round(kin.y))
    }
    const news = Object.fromEntries(now.news().map(({ id, doing: words }) => [id, words]))
    setDoing((old) => (Object.keys(news).length === Object.keys(old).length && Object.entries(news).every(([id, words]) => old[id] === words) ? old : news))
    const free = now.spares().map((spare) => ({ ...spare, taken: isTaken(now, spare) }))
    setSpares((old) => (old.length === free.length && old.every(({ id, x, taken }, i) => id === free[i]!.id && x === free[i]!.x && taken === free[i]!.taken) ? old : free))
  }, [])
  useWorldTime(stage, follow)

  const pet = ({ id }: CreatureView) => {
    stage?.pet(id)
    setChosen(id)
  }
  const scale = stage?.camera?.scale ?? 2

  return (
    <section className="quay-crew" aria-label="Your crew" data-still={failed || undefined}>
      <ul>
        {here.map((creature) => {
          const { id, species, level } = creature
          return (
            <li
              key={id}
              ref={(element) => { if (element) spots.current.set(id, element); else spots.current.delete(id) }}
              className="kin"
              data-chosen={chosen === id}
              onPointerEnter={() => stage?.hold(id)}
              onPointerLeave={() => { stage?.hold(null); setChosen(null) }}
              onFocus={() => { stage?.hold(id); setChosen(id) }}
              onBlur={() => { stage?.hold(null); setChosen(null) }}
            >
              <button type="button" className="kin-body" style={{ width: REACH_X * scale, height: REACH_Y * scale }} onClick={() => pet(creature)} aria-label={`Pet ${species.name}`}>
                {failed && <CreatureSprite sprite={species.sprite} view="front" />}
              </button>
              <div className="pixel night kin-tag">
                <p className="kin-name"><strong>{species.name}</strong> <span className="num">Lv.{level}</span></p>
                <p className="kin-doing">{doing[id] ?? 'Settling in'}</p>
                <Link to={`/collection/${id}`} onClick={pressed}>Visit</Link>
              </div>
            </li>
          )
        })}
        {failed && Array.from({ length: empty }, (_, index) => (
          <li key={index}><Link className="spare-spot" to={spareTo} aria-label="Empty place in your team">Free spot</Link></li>
        ))}
      </ul>
      {spares.map(({ id, x, y, taken }) => {
        const [left, top] = stage!.toPage(x, y)
        return <Link key={id} className="spare-spot" data-taken={taken || undefined} to={spareTo} aria-label="Empty place in your team" style={{ left, top }}>Free spot</Link>
      })}
      {crew.some(({ lost }) => lost) && (
        <button type="button" className="btn btn-dark crew-lost" onClick={() => crew.forEach(({ lost }) => lost?.())}>Lost from sight. Look again</button>
      )}
    </section>
  )
}
