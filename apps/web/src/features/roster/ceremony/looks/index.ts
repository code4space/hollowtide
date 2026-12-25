import type { Element } from '@hollowtide/contracts'
import { bloom } from './bloom'
import { ember } from './ember'
import { frost } from './frost'
import { gale } from './gale'
import { gloom } from './gloom'
import type { RiteLook } from './look'
import { lumen } from './lumen'
import { spark } from './spark'
import { stone } from './stone'
import { tide } from './tide'
import { venom } from './venom'

export const LOOKS: Record<Element, RiteLook> = { tide, ember, bloom, gale, stone, spark, frost, venom, gloom, lumen }
export type { RiteLook }
