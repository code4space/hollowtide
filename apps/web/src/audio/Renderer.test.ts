import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Job } from './perform'
import { Renderer } from './Renderer'

vi.mock('./perform.ts', () => ({ perform: (job: Job & { name: string }) => {
  if (job.name === 'hit') throw new Error('out of tune')
  return { made: job.name }
} }))

const jobOf = (name: string) => ({ kind: 'sound', name }) as Job
let workers: SlowWorker[] = []
class SlowWorker {
  onmessage: ((event: { data: object }) => void) | null = null
  onerror: (() => void) | null = null
  readonly asked: { id: number; job: { name: string } }[] = []
  done = 0
  constructor() { workers.push(this) }
  postMessage(message: SlowWorker['asked'][number]) { this.asked.push(message) }
  terminate() {}
  finish() {
    const { id, job } = this.asked[this.done++]!
    this.onmessage?.({ data: { id, rendering: { made: job.name } } })
  }
  get names() { return this.asked.map(({ job }) => job.name) }
}

afterEach(() => {
  workers = []
  vi.unstubAllGlobals()
})

describe('the renderer', () => {
  it('lets what is urgent overtake, and keeps only two at the worker', async () => {
    vi.stubGlobal('Worker', SlowWorker)
    const renderer = new Renderer()
    const patient = ['a', 'b', 'c', 'd'].map((name) => renderer.render(jobOf(name)))
    const urgent = renderer.render(jobOf('now'), { urgent: true })
    const [worker] = workers
    expect(worker!.names).toEqual(['a', 'b'])
    for (let i = 0; i < 5; i++) worker!.finish()
    expect(worker!.names).toEqual(['a', 'b', 'now', 'c', 'd'])
    expect(await urgent).toEqual({ made: 'now' })
    expect(await Promise.all(patient)).toHaveLength(4)
  })

  it('finishes everything on the page when the worker breaks, even after one that fails', async () => {
    vi.stubGlobal('Worker', SlowWorker)
    const renderer = new Renderer()
    const all = Promise.allSettled(['a', 'hit', 'c', 'd'].map((name) => renderer.render(jobOf(name))))
    workers[0]!.onerror!()
    expect((await all).map(({ status }) => status)).toEqual(['fulfilled', 'rejected', 'fulfilled', 'fulfilled'])
    expect(await renderer.render(jobOf('e'))).toEqual({ made: 'e' })
    expect(workers).toHaveLength(1)
  })
})
