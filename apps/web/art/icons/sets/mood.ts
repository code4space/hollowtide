import type { Hue } from '../kit/palette.ts'
import { curve, disc, join, mirror, oval, poly, star } from '../kit/shapes.ts'
import { Sketch } from '../kit/sketch.ts'

const INKS = { '#': 'night0', w: 'pearl5', r: 'crimson3', d: 'frost4' } as const

// One small face for everybody, so only the feeling differs
function face(hue: Hue, rows: readonly string[], ears: 'up' | 'down' = 'up') {
  const ear = ears === 'up' ? poly([[3, 9], [3.4, 1.8], [9.4, 5]], 0.8) : curve([[6.4, 6, 2], [2.8, 8.6, 2.1], [2.4, 13, 1.5]])
  return new Sketch(24)
    .fill(join(ear, mirror(ear, 12)), hue, { bevel: 2.2, lift: -0.08 })
    .fill(oval(12, 13, 9.8, 8.8), hue, { bevel: 6, lift: 0.1 })
    .stamp(5, 9, rows, INKS)
}

const content = () => face('bloom', [
  '              ',
  '  ##      ##  ',
  ' #  #    #  # ',
  '              ',
  '    #    #    ',
  '     ####     ',
])

const playful = () => face('spark', [
  '  ##     #    ',
  '  ##      ##  ',
  '  ##     #    ',
  '              ',
  '   ########   ',
  '    ##rr##    ',
  '     #rr#     ',
  '      rr      ',
])

const sleepy = () => face('gloom', [
  '              ',
  '              ',
  ' ####    #### ',
  '  ##      ##  ',
  '              ',
  '      ##      ',
  '      ##      ',
], 'down')
  .stamp(17, 0, ['######', '   ## ', '  ##  ', ' ##   ', '######'], { '#': 'frost5' })

const hungry = () => face('coral', [
  '  ##      ##  ',
  '  #w      #w  ',
  '  ##      ##  ',
  '              ',
  '   #      #   ',
  '    ######    ',
  '        dd    ',
  '        dd    ',
])

const curious = () => face('gale', [
  ' ###          ',
  '         ###  ',
  ' ww      www  ',
  ' w#     ww##w ',
  ' w#     ww##w ',
  '         www  ',
  '     ##       ',
  '     ##       ',
])

const proud = () => face('brass', [
  ' ##        ## ',
  '   #      #   ',
  '  ##      ##  ',
  '              ',
  '   #       #  ',
  '    ########  ',
])
  .fill(join(poly([[7.6, 5.6], [7, 0.6], [10, 3], [12, 0.2], [14, 3], [17, 0.6], [16.4, 5.6]], 0.2)), 'spark', { bevel: 1.6, lift: 0.16 })
  .stamp(9, 5, ['# ## #'], { '#': 'crimson3' })

const shaken = () => face('frost', [
  '   #      #   ',
  ' ##        ## ',
  '  ww      ww  ',
  '  w#      #w  ',
  '              ',
  '    #  #      ',
  '   # ## ##    ',
], 'down')
  .fill(join(disc(17.6, 5, 2), poly([[16, 4.4], [17.6, 0.6], [19.2, 4.4]])), 'tide', { bevel: 1.8, lift: 0.1 })

export const mood = { content, playful, sleepy, hungry, curious, proud, shaken }
