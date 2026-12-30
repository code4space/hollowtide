import { prefersReducedMotion } from '../lib/motion'

export interface Ticking {
  // Watched, and skipped while out of sight
  element?: Element
  tick: (dt: number, calm: boolean) => void
}
interface Member extends Ticking { seen: boolean }

const LONGEST = 0.1
// Frames a second are enough when little moves
const CALM_EVERY = 1 / 12
const ASK_EVERY = 0.5
const NEARBY = '80px'

const members = new Set<Member>()
let handle = 0
let last = 0
let owed = 0
let asked = Infinity
let calm = false
let watcher: IntersectionObserver | null = null

function watch(member: Member) {
  if (!member.element || typeof IntersectionObserver === 'undefined') return
  watcher ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) for (const one of members) if (one.element === target) one.seen = isIntersecting
    wake()
  }, { rootMargin: NEARBY })
  watcher.observe(member.element)
}

const anySeen = () => [...members].some(({ seen }) => seen)

function wake() {
  if (handle || document.hidden || !anySeen()) return
  last = performance.now()
  handle = requestAnimationFrame(run)
}

function rest() {
  cancelAnimationFrame(handle)
  handle = 0
}

function run(now: number) {
  const passed = Math.min(LONGEST, Math.max(0, (now - last) / 1000))
  last = now
  asked += passed
  if (asked > ASK_EVERY) [calm, asked] = [prefersReducedMotion(), 0]
  owed += passed
  if (!calm || owed >= CALM_EVERY) {
    for (const member of members) if (member.seen) member.tick(owed, calm)
    owed = 0
  }
  handle = anySeen() && !document.hidden ? requestAnimationFrame(run) : 0
}

const onVisibility = () => (document.hidden ? rest() : wake())

// All living creatures of a page share this. Returns how to leave
export function enrol(ticking: Ticking): () => void {
  const member: Member = { ...ticking, seen: true }
  if (!members.size) document.addEventListener('visibilitychange', onVisibility)
  members.add(member)
  watch(member)
  wake()
  return () => {
    members.delete(member)
    if (member.element && ![...members].some(({ element }) => element === member.element)) watcher?.unobserve(member.element)
    if (members.size) return
    rest()
    watcher?.disconnect()
    watcher = null
    asked = Infinity
    document.removeEventListener('visibilitychange', onVisibility)
  }
}

export const tickerState = () => ({ members: members.size, running: handle !== 0 })
