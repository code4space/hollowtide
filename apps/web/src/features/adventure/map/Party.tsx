import { useLayoutEffect, useRef, useState } from 'react'
import type { ExpeditionMemberView } from '@hollowtide/contracts'
import { animate } from '../../../lib/motion'
import { Drawn } from '../Drawn'
import { walkFrames } from '../path'
import type { Point } from './geometry'
import { LAG, legTime } from './pace'
import { FERRY } from './pier'

// Leader in front, the others behind either shoulder
const FORMATION: readonly Point[] = [{ x: 1, y: 13 }, { x: -17, y: 7 }, { x: 19, y: 6 }]
const shifted = (path: readonly Point[], { x, y }: Point) => path.map((point) => ({ x: point.x + x, y: point.y + y }))
const crewFile = (sprite: string) => `url(/chart/crew/${sprite}.png)`

// Only the leader looks out from the ferry
const LOOKOUT: Point = { x: 5, y: -2 }

interface Props {
  team: ExpeditionMemberView[]
  nodeId: string
  spot: Point
  pathFrom: (id: string) => Point[] | null
}

export function Party({ team, nodeId, spot, pathFrom }: Props) {
  const group = useRef<HTMLDivElement>(null)
  const last = useRef(nodeId)
  const [way, setWay] = useState<'west' | 'east'>('east')
  const [walking, setWalking] = useState(false)

  useLayoutEffect(() => {
    if (last.current === nodeId) return
    const path = pathFrom(last.current)
    last.current = nodeId
    if (!path) return
    setWay(path.at(-1)!.x < path[0]!.x ? 'west' : 'east')
    setWalking(true)
    let live = true
    const walks = [...group.current!.children].map((member, i) =>
      animate(member, walkFrames(shifted(path, FORMATION[i]!)), { duration: legTime(path), delay: i * LAG, fill: 'backwards' }))
    void Promise.all(walks).then(() => live && setWalking(false))
    return () => {
      live = false
    }
  }, [nodeId, pathFrom])

  const aboard = nodeId === FERRY
  const members = team.slice(0, aboard ? 1 : FORMATION.length)

  return (
    <>
    {aboard && <Drawn name="ferry" x={spot.x - 17} y={spot.y - 27} className="party-ferry" />}
    <div ref={group} className="party" data-way={way} data-walking={walking} data-testid="party-marker" aria-hidden>
      {members.map(({ creatureId, sprite, health }, i) => {
        const { x, y } = aboard ? LOOKOUT : FORMATION[i]!
        return (
          <span
            key={creatureId}
            className="crew"
            data-fainted={health === 0}
            style={{ transform: `translate(calc(${spot.x + x} * var(--u)), calc(${spot.y + y} * var(--u)))`, zIndex: y }}
          >
            <span className="crew-art" style={{ backgroundImage: crewFile(sprite), animationDelay: `${i * -0.37}s` }} />
          </span>
        )
      })}
    </div>
    </>
  )
}
