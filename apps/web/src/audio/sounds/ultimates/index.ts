import { renderSound } from '../bank.ts'
import type { Part, UltimateId } from './beats.ts'

/** One half of an ultimate, for one or both ears. */
export const renderUltimate = (_id: UltimateId, part: Part): Float32Array[] => [renderSound(part === 'rise' ? 'ultRise' : 'ultStrike')]
