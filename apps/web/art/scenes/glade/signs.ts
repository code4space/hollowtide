import { Sketch } from '../../icons/kit/sketch.ts'
import type { Swatch } from '../../icons/kit/sketch.ts'
import { saveImage } from '../title/sheet.ts'

const SIZE = 16
const icon = (rows: readonly string[], key: Readonly<Record<string, Swatch>>) => new Sketch(SIZE).stamp(1, 1, rows, key).outline().toCanvas()

// Everybody who came signs here
const book = icon([
  '            ff',
  '           ffF',
  ' cccccc cccfF ',
  'wcccccdcccffFw',
  'wclllcdcclfFcw',
  'wcccccdccbFccw',
  'wcllccdcblcccw',
  'wcccccdccccccw',
  'wclllcdcllcccw',
  'wCCCCCdCCCCCCw',
  'WwwwwwrwwwwwwW',
  '      rr      ',
  '      r       ',
], { c: 'cream5', C: 'cream3', d: 'cream2', l: 'slate2', w: 'wood3', W: 'wood2', f: 'frost5', F: 'frost3', b: 'brass2', r: 'crimson3' })

// A heavy pan and a light one
const scales = icon([
  '      Bb      ',
  '      Bb BBBb ',
  '    BBBbBb s  ',
  ' BBBb Bb   s  ',
  '  s   Bb   s  ',
  '  s   Bb   s  ',
  '  s   Bb BBBBb',
  '  s   Bb  bbb ',
  ' rpR  Bb      ',
  'BBBBb Bb      ',
  ' bbb  Bb      ',
  '      Bb      ',
  '    BBBBbb    ',
  '   BBbbbbbb   ',
], { B: 'brass4', b: 'brass2', s: 'steel4', r: 'coral3', p: 'coral5', R: 'coral2' })

export const drawSigns = () => saveImage('glade/signs', SIZE * 2, SIZE, (layer) => [book, scales].forEach((canvas, i) => layer.paste(canvas, i * SIZE, 0)))
