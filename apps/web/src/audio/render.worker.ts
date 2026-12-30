import { perform, type Job } from './perform.ts'

interface Scope {
  onmessage: ((event: MessageEvent<{ id: number; job: Job }>) => void) | null
  postMessage: (message: unknown, transfer: Transferable[]) => void
}

const scope = self as unknown as Scope

scope.onmessage = ({ data: { id, job } }) => {
  const rendering = perform(job)
  const samples = [...rendering.channels, ...[rendering.danger, rendering.storm].filter((layer) => layer !== null)]
  scope.postMessage({ id, rendering }, samples.map((channel) => channel.buffer as ArrayBuffer))
}
