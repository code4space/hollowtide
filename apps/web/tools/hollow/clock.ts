// Time and chance only move when somebody asks, so two pictures can be compared.
// &live in the address leaves them alone
declare global { interface Window { advance: (seconds: number) => void; reseed: () => void; realNow: () => number } }

const FRAME = 1000 / 60
const SEED = 7
window.realNow = performance.now.bind(performance)

function hold() {
  const waiting = new Map<number, FrameRequestCallback>()
  let [now, seed, last] = [1000, SEED, 0]
  performance.now = () => now
  Date.now = () => 1767000000000
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  window.reseed = () => { seed = SEED }
  window.requestAnimationFrame = (task) => { waiting.set(++last, task); return last }
  window.cancelAnimationFrame = (id) => void waiting.delete(id)
  window.advance = (seconds) => {
    for (const end = now + seconds * 1000; end - now > 0.01;) {
      now += Math.min(FRAME, end - now)
      for (const [id, task] of [...waiting]) if (waiting.delete(id)) task(now)
    }
  }
}

const isLive = new URLSearchParams(location.search).has('live')
if (!isLive) hold()

export {}
