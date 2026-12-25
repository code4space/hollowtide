import type { Ctx } from '../canvas'
import type { View } from '../view'
import type { Life } from './kinds'
import * as scenes from './scenes'
import * as swarms from './swarms'

type Drawer = (ctx: Ctx, life: never, view: View, time: number) => void
const { arcs, bubbles, butterflies, flow, fog, glints, gulls, kites, swells, veil, wisps } = scenes
const { embers, gusts, motes, petals, rain, seeds, snow, sparkles } = swarms
const DRAWERS: Record<Life['kind'], Drawer> = {
  arcs, bubbles, butterflies, embers, flow, fog, glints, gulls, gusts, kites, motes, petals, rain, seeds, snow, sparkles, swells, veil, wisps,
}

export function drawLife(ctx: Ctx, all: readonly Life[], view: View, time: number, front: boolean) {
  for (const life of all) if ((life.front ?? false) === front) DRAWERS[life.kind](ctx, life as never, view, time)
}
