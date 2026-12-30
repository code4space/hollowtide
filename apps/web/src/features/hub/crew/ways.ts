import type { Random } from '../../../life/random'
import { placeOf, type Crew, type Kin } from './kin'
import { blocked, route, type Ground, type Solid, type Step } from '../../../life/ground'

// Room for a body if there is some, else for a face
const ROOMS = [{ halfX: 42, halfY: 60 }, { halfX: 22, halfY: 34 }]
const STRIDE = 22
const [TRIES, FAR_ENOUGH] = [14, 60]

const holds = (ground: Ground, [x, y]: Step) => blocked(ground, x, y)

function between([ax, ay]: Step, [bx, by]: Step): Step[] {
  const count = Math.ceil(Math.hypot(bx - ax, by - ay) / STRIDE)
  return Array.from({ length: count }, (_, i) => [ax + ((bx - ax) * (i + 1)) / count, ay + ((by - ay) * (i + 1)) / count] as const)
}

// Where the others are, and where they are about to pass
function spotsOf(crew: Crew, me: Kin): Step[] {
  return crew.kin.filter(({ id }) => id !== me.id && id !== me.mate).flatMap((other) => {
    const goal = placeOf(crew, other)
    const spots: Step[] = [[other.x, other.y - other.z], ...(goal ? [[goal.x, goal.y - goal.z] as const] : [])]
    let from: Step = other.leap ? [other.leap.to[0], other.leap.to[1]] : [other.x, other.y]
    for (const to of other.path) {
      spots.push(...between(from, to))
      from = to
    }
    return spots
  })
}

// Around everybody, or not at all
export function way(crew: Crew, me: Kin, ground: Ground, from: Step, to: Step): Step[] | null {
  const spots = [...spotsOf(crew, me), ...(ground.folk ?? [])]
  for (const room of ROOMS) {
    const path = around(spots.map(([x, y]) => ({ x, y, ...room })), me, ground, from, to)
    if (path) return path
  }
  return null
}

function around(all: readonly Solid[], me: Kin, ground: Ground, from: Step, to: Step): Step[] | null {
  // Waits on its perch while somebody sits below
  if (me.place && holds({ ...ground, solids: all }, from)) return null
  const others = all.filter((solid) => !holds({ ...ground, solids: [solid] }, from))
  if (holds({ ...ground, solids: others }, to)) return null
  return route({ ...ground, solids: [...ground.solids, ...others] }, from, to)
}

// Out for a walk and home again
export function stroll(crew: Crew, me: Kin, ground: Ground, from: Step, home: Step, random: Random): Step[] | null {
  for (let i = 0; i < TRIES; i++) {
    const spot: Step = [ground.left + random() * (ground.right - ground.left), ground.back + random() * (ground.front - ground.back)]
    if (holds(ground, spot) || Math.hypot(spot[0] - from[0], (spot[1] - from[1]) * 2) < FAR_ENOUGH) continue
    const out = way(crew, me, ground, from, spot)
    const back = out && way(crew, me, ground, spot, home)
    if (back) return [...out, ...back]
  }
  return null
}
