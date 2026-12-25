import type { PracticeId } from '@hollowtide/contracts'
import type { Script } from '../types'
import { captain } from './captain'
import { elements } from './elements'
import { together } from './together'
import { turns } from './turns'
import { ultimates } from './ultimates'

const SCRIPTS: Partial<Record<PracticeId, Script>> = { turns, elements, together, ultimates, captain }

export const scriptOf = (lesson: PracticeId | null | undefined): Script | null => (lesson ? SCRIPTS[lesson] ?? null : null)
