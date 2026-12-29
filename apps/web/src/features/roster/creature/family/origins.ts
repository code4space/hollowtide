import type { Origin } from '@hollowtide/contracts'

export const ORIGINS: Record<Origin, { name: string; text: string }> = {
  raised: { name: 'Raised by you', text: 'You were there for all of it' },
  grown: { name: 'Came grown', text: 'It had a life before you met' },
}
