import type { ActName } from './acts'

// Poses a scene asks for, and the act that holds them
export const STAGED = { idle: null, windup: 'poised', strike: 'struck', cast: 'casting', hurt: 'reeling' } as const satisfies Record<string, ActName | null>
export type StagedPose = keyof typeof STAGED
