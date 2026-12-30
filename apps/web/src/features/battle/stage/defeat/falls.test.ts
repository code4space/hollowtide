import { describe, expect, it } from 'vitest'
import { FORMS } from '../../../../audio/names'
import { FALLS, drawFall, emptyBoard } from './falls'
import { BOARD, bodyFrom, FIELD, painter } from './pixels'
import { DEFEAT_STYLES, defeatOf, defeatSound, fallTime } from './styles'
import { SOUNDS } from '../../../../audio/names'

// A round body of one colour
function someBody() {
  const data = new Uint8ClampedArray(FIELD.cell ** 2 * 4)
  for (let y = 20; y < 90; y++) for (let x = 20; x < 76; x++) if (((x - 48) / 28) ** 2 + ((y - 55) / 35) ** 2 < 1) data.set([200, 90, 60, 255], (y * FIELD.cell + x) * 4)
  return bodyFrom(data)!
}
const boardAt = (style: (typeof DEFEAT_STYLES)[number], t: number) => {
  const pixels = emptyBoard()
  drawFall(style, someBody(), t, painter(pixels))
  return pixels
}
const solid = (pixels: Uint8ClampedArray) => pixels.filter((_, i) => i % 4 === 3 && pixels[i]! > 0).length

describe('defeats', () => {
  it('knows how every form falls, and plays a sound for it', () => {
    const used = new Set(FORMS.map(defeatOf))
    expect([...used].sort()).toEqual([...DEFEAT_STYLES].sort())
    for (const style of DEFEAT_STYLES) expect(SOUNDS).toContain(defeatSound(style))
  })

  it('lets a loaf crumble, dough sink and a sleeper curl up', () => {
    expect(['breadnought', 'crumbino', 'hibernaut', 'astrolabrador', 'dragonflute'].map(defeatOf)).toEqual(['crumble', 'deflate', 'curlUp', 'lightOut', 'blowAway'])
  })
  it('lets a body from the shore go its own way', () => {
    expect(['chimlet', 'fumigator', 'stingalong', 'scorpylon', 'egretful', 'monocalf', 'telescopard'].map(defeatOf)).toEqual(['curlUp', 'burnOut', 'curlUp', 'shortOut', 'dissolve', 'topple', 'lightOut'])
  })
  it.each([
    ['aspicle', 'unravel'], ['cobrrra', 'shatter'], ['chinchillow', 'deflate'], ['eiderdowager', 'lightOut'],
    ['waddlet', 'topple'], ['mallardroit', 'blowAway'], ['jouley', 'shortOut'], ['wombattery', 'crumble'],
  ])('lets %s fall as what it is made of', (form, style) => expect(defeatOf(form)).toBe(style))

  it.each(DEFEAT_STYLES)('starts %s from the whole body', (style) => {
    const body = someBody()
    expect(solid(boardAt(style, 0))).toBeGreaterThan(body.count * 0.9)
    expect(FALLS[style]).toBeTypeOf('function')
  })

  it('never looks the same twice', () => {
    for (const t of [0.5, 1]) {
      const looks = DEFEAT_STYLES.map((style) => Buffer.from(boardAt(style, t)).toString('base64'))
      expect(new Set(looks).size).toBe(DEFEAT_STYLES.length)
    }
  })

  it('leaves something small, and never a whole body', () => {
    const body = someBody()
    for (const style of DEFEAT_STYLES.filter((one) => !['topple', 'curlUp', 'deflate'].includes(one))) expect(solid(boardAt(style, 1)), style).toBeLessThan(body.count * 0.9)
  })

  it('holds nobody up for long, except a Warden', () => {
    for (const style of DEFEAT_STYLES) {
      expect(fallTime(style)).toBeLessThanOrEqual(1.25)
      expect(fallTime(style, true)).toBeGreaterThan(fallTime(style))
    }
    expect(BOARD.width).toBeGreaterThan(FIELD.cell)
  })
})
