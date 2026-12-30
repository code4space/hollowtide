import { arrivals } from './arrivals.ts'
import type { Part, UltimateId } from './beats.ts'
import { bloom, lowWater } from './bloom.ts'
import { dreams } from './dreams.ts'
import { ember, meltdown } from './ember.ts'
import { frost } from './frost.ts'
import { allPoints, gale } from './gale.ts'
import { gloom } from './gloom.ts'
import { lumen } from './lumen.ts'
import { spark } from './spark.ts'
import { perform, type Ultimate } from './stage.ts'
import { lastBell, stone } from './stone.ts'
import { tide, tideComesHome } from './tide.ts'
import { venom } from './venom.ts'

export const RECIPES: Record<UltimateId, Ultimate> = {
  ...tide, ...ember, ...bloom, ...gale, ...stone, ...spark, ...frost, ...venom, ...gloom, ...lumen, ...dreams, ...arrivals,
  lastBell, lowWater, meltdown, allPoints, tideComesHome,
}

/** One half of an ultimate for both ears. */
export const renderUltimate = (id: UltimateId, part: Part): Float32Array[] => perform(RECIPES[id][part], id, part)
