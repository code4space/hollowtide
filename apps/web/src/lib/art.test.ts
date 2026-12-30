import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Feature, MasteryRank, Origin, PlaceId, ProgramId, Resource, Stance, StrategyId, VowId } from '@hollowtide/contracts'
import {
  emblemLife, emblemOf, featureIcon, masteryIcon, originIcon, placeIcon, programIcon, resourceIcon, rungIcon, stanceIcon, strategyIcon, treasureIcon, vowIcon, zoneIcon, type Rung, type Zone,
} from './art'

const PUBLIC = path.join(import.meta.dirname, '../../public')
const missing = (files: string[]) => files.filter((file) => !existsSync(path.join(PUBLIC, file)))

const PLACES: Record<PlaceId, true> = { glade: true, stair: true, orrery: true }
const PROGRAMS: Record<ProgramId, true> = { wheel: true, errands: true, songs: true }
const STRATEGIES: Record<StrategyId, true> = { balanced: true, burst: true, sustain: true, combo: true, weather: true, control: true, ultimate: true, slayer: true }
const STANCES: Record<Stance | 'mate', true> = { balanced: true, aggressive: true, defensive: true, boss: true, mate: true }
const VOWS: Record<VowId, true> = { nobodyFalls: true, ownHands: true, everybodyWhole: true, swallowTheDark: true, letItRise: true, eyesOnIt: true }
const ORIGINS: Record<Origin, true> = { raised: true, grown: true }
const RUNGS: Record<Rung, true> = { touch: true, mastery: true, steady: true, practised: true, radiant: true }
const ZONES: Record<Zone, true> = { perfect: true, good: true, wait: true }
const MASTERIES: MasteryRank[] = [0, 1, 2, 3, 4, 5]
const FOUND: Resource[] = ['amber', 'notes', 'log', 'memoir']
const DEEDS: Feature[] = ['mill', 'mate', 'stair', 'orrery', 'calling']

const idsOf = <T extends string>(all: Record<T, true>) => Object.keys(all) as T[]

describe('pictures of Wild Shores', () => {
  it.each([
    ['hollows', idsOf(PLACES).flatMap((id) => [placeIcon(id), placeIcon(id, true)])],
    ['mill programs', idsOf(PROGRAMS).map(programIcon)],
    ['strategies', idsOf(STRATEGIES).map(strategyIcon)],
    ['orders of the first mate', idsOf(STANCES).map(stanceIcon)],
    ['vows', idsOf(VOWS).map(vowIcon)],
    ['origins', idsOf(ORIGINS).map(originIcon)],
    ['rungs', idsOf(RUNGS).map(rungIcon)],
    ['ring zones', idsOf(ZONES).map(zoneIcon)],
    ['mastery ranks', MASTERIES.map(masteryIcon)],
    ['things to find', FOUND.map(resourceIcon)],
    ['treasures', (['amber', 'echoes'] as const).flatMap((id) => [treasureIcon(id), treasureIcon(id, true)])],
    ['features opened by deeds', DEEDS.map(featureIcon)],
    ['the mill at the harbour', [emblemOf('mill'), emblemOf('mill', true), emblemLife('mill'), emblemLife('mill', true)]],
  ])('has every one of the %s', (_, files) => {
    expect(missing(files)).toEqual([])
  })
})
