import { useEffect, useMemo, useRef, useState } from 'react'
import type { IslandView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useShortcuts, type Shortcuts } from '../../../input/shortcuts'
import { prefersReducedMotion } from '../../../lib/motion'
import { at, sizeOf } from '../art'
import { Drawn } from '../Drawn'
import { useDrawnSize } from '../useDrawnSize'
import { ChartIsland } from './ChartIsland'
import { ChartSlip } from './ChartSlip'
import { Course } from './Course'
import { Desk } from './Desk'
import { Ferry } from './Ferry'
import { planChart } from './layout'
import './chart.css'

const USUAL = { width: 340, height: 250 }
const ROSE = sizeOf('rose')

export function SeaChart({ islands, onOpen }: { islands: IslandView[]; onOpen: (id: string) => void }) {
  const newest = Math.max(0, islands.findLastIndex(({ unlocked }) => unlocked))
  const [picked, setPicked] = useState(newest)
  const [harbour, setHarbour] = useState(newest)
  const [sheet, size] = useDrawnSize<HTMLDivElement>(USUAL)
  const list = useRef<HTMLOListElement>(null)
  const plan = useMemo(() => planChart(islands.length, size), [islands.length, size])
  const island = islands[picked] ?? islands[newest]!
  const calm = islands.every(({ completed }) => completed)
  const { rose, serpent, whale } = plan.things
  const centre = rose ? { x: rose.x + ROSE[0] / 2, y: rose.y + ROSE[1] / 2 + 4 } : { x: size.width / 2, y: size.height / 2 }

  function choose(index: number) {
    if (index === picked) return
    audio.play('page')
    setPicked(index)
    if (islands[index]!.unlocked) setHarbour(index)
  }

  // An upright chart is longer than the screen
  useEffect(() => {
    if (plan.tall) list.current?.children[picked]?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [picked, plan.tall])

  const byNumber: Shortcuts = Object.fromEntries(islands.map(({ name }, i) => [`${i + 1}`, { run: () => choose(i), label: name }]))
  useShortcuts({ ...byNumber, g: { run: () => island.unlocked && onOpen(island.id), label: 'Go ashore' } }, { title: 'Sea chart' })

  return (
    <div className="chart-room" data-tall={plan.tall}>
      <div className="chart-table" aria-hidden />
      <div className="chart-sheet" ref={sheet}>
        <div className="chart-water" aria-hidden>
          <span className="chart-rhumbs" style={at(centre.x, centre.y)} />
          <span className="chart-fold down" />
          <span className="chart-fold down second" />
          <span className="chart-fold across" />
          <Drawn name="stain" className="chart-stain" />
          <span className="chart-wave" data-calm={calm} />
          {rose && <Drawn name="rose" {...rose} />}
          {serpent && <Drawn name="serpent" {...serpent} className="chart-beast" />}
          {whale && <Drawn name="whale" {...whale} className="chart-beast" />}
        </div>
        <Course islands={islands} plan={plan} {...size} />
        <ol className="chart-isles" ref={list} aria-label="Islands of the Archipelago">
          {islands.map((each, i) => (
            <ChartIsland
              key={each.id}
              island={each}
              index={i}
              foot={plan.islands[i]!}
              chosen={each.id === island.id}
              current={i === newest && !each.completed}
              onChoose={() => choose(i)}
            />
          ))}
        </ol>
        <Ferry moorings={plan.moorings} stop={harbour} />
        <span className="chart-frame" aria-hidden />
      </div>
      <Desk />
      <ChartSlip island={island} onOpen={onOpen} />
    </div>
  )
}
