import type { Job, Rendering } from './perform.ts'

interface Waiting {
  job: Job
  resolve: (rendering: Rendering) => void
  reject: (reason: unknown) => void
}

/** Runs render jobs in a worker, or on the page when workers fail. */
export class Renderer {
  private worker: Worker | null = null
  private broken = typeof Worker === 'undefined'
  private waiting = new Map<number, Waiting>()
  private count = 0

  render(job: Job): Promise<Rendering> {
    return new Promise((resolve, reject) => {
      const id = this.count++
      this.waiting.set(id, { job, resolve, reject })
      if (this.broken) void this.renderHere(id)
      else this.open()?.postMessage({ id, job })
    })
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
    this.waiting.delete(id)
  }

  private fallBack() {
    this.broken = true
    this.worker?.terminate()
    this.worker = null
    for (const id of this.waiting.keys()) void this.renderHere(id)
  }

  private async renderHere(id: number) {
    const entry = this.waiting.get(id)
    if (!entry) return
    try {
      const { perform } = await import('./perform.ts')
      this.settle(id, perform(entry.job))
    } catch (error) {
      this.waiting.delete(id)
      entry.reject(error)
    }
  }
}
