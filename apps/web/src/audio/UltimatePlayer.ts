import { ClipCache } from './ClipCache.ts'
import type { Job } from './perform.ts'
import { isUltimate, type Part, type UltimateId } from './sounds/ultimates/beats.ts'

type UltimateJob = Extract<Job, { kind: 'ultimate' }>

const PER_BATTLE = 6
// both ears of both parts, about 6 MB
const BUDGET = 48
const keyOf = ({ id, part }: { id: UltimateId; part: Part }) => `${id} ${part}`

/** Keeps the ultimates of a battle ready. */
export class UltimatePlayer {
  private readonly cache = new ClipCache(BUDGET)
  private queue: UltimateJob[] = []
  private working = false

  constructor(private readonly render: (job: UltimateJob) => Promise<AudioBuffer>) {}

  get(id: string, part: Part) {
    return isUltimate(id) ? this.cache.get(keyOf({ id, part })) : undefined
  }

  /** Renders both parts of each, one at a time so that voices get their turn. */
  prepare(ids: readonly string[], keepOthers = false) {
    const wanted = [...new Set(ids)].filter(isUltimate).slice(0, PER_BATTLE)
    const jobs = wanted.flatMap((id) => (['rise', 'strike'] as const).map((part): UltimateJob => ({ kind: 'ultimate', id, part })))
    this.queue = keepOthers ? [...jobs, ...this.queue] : jobs
    void this.work()
  }

  private async work() {
    if (this.working) return
    this.working = true
    for (let job = this.queue.shift(); job; job = this.queue.shift()) {
      if (this.cache.get(keyOf(job))) continue
      const clip = await this.render(job).catch(() => null)
      if (clip) this.cache.add(keyOf(job), clip)
    }
    this.working = false
  }
}
