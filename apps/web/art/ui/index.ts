import type { Canvas } from '../kit/png.ts'
import { brass, BRASS_SLICE, glint } from './materials/brass.ts'
import { brassButton, BUTTON_SLICE, enamel, nightButton, timberButton, type State } from './materials/buttons.ts'
import {
  badge, banner, BANNER_SLICE, bar, bracket, CAP_SLICE, field, fieldOn, keycap, KEYCAP_SLICE, lashing, pill, ropeAcross, ropeDown, slot, slotOn, SMALL_SLICE, tab, TAB_SLICE, tip,
} from './materials/fittings.ts'
import { night, NIGHT_SLICE, pane } from './materials/night.ts'
import { grain, paper, PAPER_SLICE, paperLit } from './materials/paper.ts'
import { board, sign, TIMBER_SLICE } from './materials/timber.ts'
import { arrowGlyph, checkbox, halo, knob, medal, medalStar, medalWood, radio } from './materials/tokens.ts'
import { swell } from './materials/swell.ts'
import { scrim, veil } from './materials/veils.ts'
import { BRASS } from './kit.ts'

interface Frame {
  draw: () => Canvas
  slice: { top: number; right: number; bottom: number; left: number }
  // Fill colour behind a hollow frame, for the review sheet
  back?: string
}

const states = (name: string, draw: (state: State) => Canvas, back?: string): Record<string, Frame> => ({
  [name]: { draw: () => draw('rest'), slice: BUTTON_SLICE, back },
  [`${name}-hover`]: { draw: () => draw('hover'), slice: BUTTON_SLICE, back },
  [`${name}-down`]: { draw: () => draw('down'), slice: { ...BUTTON_SLICE, bottom: BUTTON_SLICE.bottom - 1 }, back },
})

export const FRAMES: Record<string, Frame> = {
  paper: { draw: paper, slice: PAPER_SLICE, back: '#f8eed6' },
  'paper-lit': { draw: paperLit, slice: PAPER_SLICE, back: '#fffdf5' },
  night: { draw: night, slice: NIGHT_SLICE, back: '#211d42' },
  sign: { draw: sign, slice: TIMBER_SLICE },
  timber: { draw: board, slice: TIMBER_SLICE },
  brass: { draw: brass, slice: BRASS_SLICE, back: '#f0ae3c' },
  ...states('btn', enamel, '#12706c'),
  'btn-off': { draw: () => enamel('off'), slice: { ...BUTTON_SLICE, bottom: 6 }, back: '#cfc4ab' },
  'btn-on': { draw: () => enamel('rest', BRASS[4]!), slice: BUTTON_SLICE, back: '#332d5e' },
  ...states('btn-brass', brassButton, '#f0ae3c'),
  ...states('btn-timber', timberButton),
  ...states('btn-night', nightButton),
  slot: { draw: slot, slice: SMALL_SLICE, back: '#e2cfa0' },
  'slot-on': { draw: slotOn, slice: SMALL_SLICE, back: '#fffdf5' },
  field: { draw: field, slice: SMALL_SLICE, back: '#fffdf5' },
  'field-on': { draw: fieldOn, slice: SMALL_SLICE, back: '#fffdf5' },
  pill: { draw: pill, slice: SMALL_SLICE, back: '#211d42' },
  tip: { draw: tip, slice: SMALL_SLICE, back: '#211d42' },
  badge: { draw: badge, slice: SMALL_SLICE, back: '#b8362a' },
  keycap: { draw: keycap, slice: KEYCAP_SLICE },
  bar: { draw: bar, slice: CAP_SLICE, back: '#3b3560' },
  tab: { draw: () => tab(false), slice: TAB_SLICE, back: '#e2cfa0' },
  'tab-on': { draw: () => tab(true), slice: TAB_SLICE, back: '#f8eed6' },
  banner: { draw: banner, slice: BANNER_SLICE, back: '#b8362a' },
}

export const TILES: Record<string, () => Canvas> = {
  grain, pane, glint, bracket, 'rope-down': ropeDown, 'rope-across': ropeAcross, lashing,
  hood: () => veil('top', 26, 0.8),
  'veil-top': () => veil('top', 48, 0.42), 'veil-bottom': () => veil('bottom', 64, 0.5),
  'veil-left': () => veil('left', 72, 0.4), 'veil-right': () => veil('right', 72, 0.4),
  scrim, swell, knob, medal, halo, 'medal-wood': medalWood, 'medal-star': medalStar, 'key-arrow': arrowGlyph,

  radio: () => radio(false), 'radio-on': () => radio(true), checkbox: () => checkbox(false), 'checkbox-on': () => checkbox(true),
}
