import type { Job, Rendering } from './perform.ts'

interface Waiting {
  job: Job
  resolve: (rendering: Rendering) => void
  reject: (reason: unknown) => void
}

// the worker never idles, and nobody waits behind a long queue
const AHEAD = 2

/** Runs render jobs in a worker, or on the page when workers fail. Urgent ones overtake the rest. */
export class Renderer {
  private worker: Worker | null = null
  private broken = typeof Worker === 'undefined'
  private readonly waiting = new Map<number, Waiting>()
  private readonly running = new Set<number>()
  private readonly urgent: number[] = []
  private readonly patient: number[] = []
  private count = 0

  render(job: Job, { urgent = false } = {}): Promise<Rendering> {
    return new Promise((resolve, reject) => {
      const id = this.count++
      this.waiting.set(id, { job, resolve, reject })
      ;(urgent ? this.urgent : this.patient).push(id)
      this.next()
    })
  }

  private next() {
    while (this.running.size < AHEAD) {
      const id = this.urgent.shift() ?? this.patient.shift()
      if (id === undefined) return
      this.running.add(id)
      if (this.broken) void this.renderHere(id)
      else this.open()?.postMessage({ id, job: this.waiting.get(id)!.job })
    }
  }

  private open() {
    if (this.worker) return this.worker
    try {
      this.worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = ({ data }: MessageEvent<{ id: number; rendering: Rendering }>) => this.settle(data.id, data.rendering)
      this.worker.onerror = () => this.fallBack()
    } catch {
      this.fallBack()
    }
    return this.worker
  }

  private settle(id: number, rendering: Rendering) {
    this.waiting.get(id)?.resolve(rendering)
    this.leave(id)
  }

  private leave(id: number) {
    this.waiting.delete(id)
    this.running.delete(id)
    this.next()
  }

  private fallBack() {
    this.broken = true
    this.worker?.terminate()
    this.worker = null
    for (const id of this.running) void this.renderHere(id)
  }

  private async renderHere(id: number) {
    const entry = this.waiting.get(id)
    if (!entry) return
    try {
      const { perform } = await import('./perform.ts')
      this.settle(id, perform(entry.job))
    } catch (error) {
      entry.reject(error)
      this.leave(id)
    }
  }
}
