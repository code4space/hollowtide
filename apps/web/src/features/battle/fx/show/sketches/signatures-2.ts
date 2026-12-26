import { drift, geyser, twinkle } from '../../parts'
import { F } from '../../../../../life/frames'
import { between, ease, luck, mix, range, span } from '../kit'
import { cracks, dropTo, shock, smoke } from '../pieces'
import { fade, over, pop, TURN, type Sketch } from './shared'

export const NIGHT_SIGNATURES: Record<string, Sketch> = {
  // The dark closes in until one flame is left
  lastLight: (s) => {
    const { x, y } = s.target
    const far = Math.hypot(s.width, s.height)
    s.paint(0, 0.8, (b, k) => b.hoop(x, y, far, '#120c26', far - mix(150, 17, ease.in(span(k, 0, 0.46))), 0.86 * span(k, 0, 0.1) * fade(k, 0.6)), 'back')
    s.paint(0, 0.4, (b, k, t) => {
      const high = mix(26, 8, ease.in(k)) + Math.sin(t * 40) * 2
      b.poly([{ x: x - 9, y: y + 4 }, { x: x - 2, y: y - high }, { x: x + 9, y: y + 4 }, { x, y: y + 12 }], '#ff8a2e')
      b.poly([{ x: x - 4, y: y + 5 }, { x, y: y - high * 0.5 }, { x: x + 4, y: y + 5 }, { x, y: y + 10 }], '#fff0a8')
    })
    smoke(s, 0.42, { x, y: y - 6 }, { count: 5, reach: 10, size: 7, rise: 46, lasts: 0.5 })
  },
  // A wolf twice its size, made of nothing
  hollowHowl: (s) => {
    s.echo(0, 0.7, (k) => ({ x: s.me.x - s.ahead * 10, y: s.me.feet, size: 2, alpha: 0.42 * span(k, 0, 0.2) * fade(k, 0.6) }), { frame: F.idle[0], tint: '#8a6ff0', layer: 'back' })
    const from = { x: s.me.x + s.ahead * 14, y: s.me.top + 14 }
    const turn = Math.atan2(s.target.y - from.y, s.target.x - from.x)
    range(5).forEach((i) => s.paint(i * 0.05, 0.36, (b, k) => {
      const at = between(from, s.target, k)
      const big = mix(9, 40, k)
      const arc = range(11).map((j) => ({ x: at.x + Math.cos(turn + (j / 10 - 0.5) * 2) * big, y: at.y + Math.sin(turn + (j / 10 - 0.5) * 2) * big }))
      b.stroke(arc, '#1b1542', 6, 6, fade(k, 0.7))
      b.stroke(arc, i % 2 ? '#ffffff' : '#c3a8ff', 3, 3, fade(k, 0.7))
    }))
  },
  slowPaint: (s) => {
    const { x, w, top, feet } = s.target
    const paints = ['#8a3fd0', '#c6f04a', '#5b2478']
    const wide = w + 16
    range(9).forEach((i) => s.paint(i * 0.02, 0.95 - i * 0.02, (b, k) => {
      const at = x - wide / 2 + (i + 0.5) * (wide / 9)
      const from = Math.max(0, top - 34 + luck(i) * 8)
      const long = mix(0, (feet - from) * (0.5 + luck(i + 3) * 0.5), ease.in(span(k, 0, 0.42)))
      if (long < 3) return
      const color = paints[i % 3]!
      b.rect(at - 6, from, 12, long, color, fade(k))
      b.disc(at, from + long, 7, color, fade(k))
      b.rect(at - 3, from + 4, 2, long * 0.7, '#ffffff', 0.55 * fade(k))
    }))
    s.paint(0.4, 0.55, (b, k) => range(5).forEach((i) => b.disc(x + (i - 2) * 17, feet + (i % 2) * 5, (6 + luck(i) * 7) * ease.out(span(k, 0, 0.3)), paints[i % 3]!, fade(k), 0.35)), 'back')
  },
  bitterMedicine: (s) => {
    const at = { x: s.target.x - s.ahead * 34, y: Math.max(48, s.target.top - 26) }
    const lip = { x: s.target.x + s.ahead * 2, y: at.y + 8 }
    s.paint(0.2, 0.42, (b, k) => {
      const low = mix(lip.y, s.target.y, ease.in(span(k, 0, 0.35)))
      b.stroke([lip, { x: s.target.x + s.ahead * 4, y: low }], '#5b2478', 8, 8, fade(k))
      b.stroke([lip, { x: s.target.x + s.ahead * 4, y: low }], '#b065d6', 4, 4, fade(k))
    })
    s.thing('bottle', 0, 0.75, (k) => ({ ...at, frame: 4 - 4 * span(k, 0.25, 0.75), turn: s.ahead * 0.3 * ease.both(span(k, 0.04, 0.26)), alpha: span(k, 0, 0.1) * fade(k) }))
    // It does not taste good
    s.burst(0.36, s.target, [geyser('bubble', { count: 10 }), twinkle('plus', { count: 8, size: 2, delay: 0.08 })], ['#b065d6', '#c6f04a', '#7ed67a'])
  },
}

export const STONE_SIGNATURES: Record<string, Sketch> = {
  // The end of the sentence
  fullStop: (s) => {
    const { x, feet } = s.target
    s.thing('boulder', 0.04, 0.72, (k) => {
      const landed = span(k, 0.38, 0.5)
      const flat = Math.sin(landed * Math.PI)
      return { x, y: dropTo(span(k, 0, 0.38), 90, feet + 4), size: 2, foot: true, wide: 1 + flat * 0.14, tall: 1 - flat * 0.16, alpha: fade(k, 0.7) }
    })
    cracks(s, 0.32, s.target, { reach: 84, stays: false })
    shock(s, 0.32, s.target, { reach: 100, color: '#e8d6b0' })
    smoke(s, 0.32, { x, y: feet }, { count: 12, reach: 70, size: 11, colors: ['#e8d6b0', '#c9ae80', '#8a6a44'], rise: 10, lasts: 0.55 })
  },
  circleOfStones: (s) => {
    const { x, w, feet } = s.teamMid
    const count = 6
    const spots = range(count).map((i) => {
      const angle = Math.PI + (i / (count - 1)) * Math.PI
      return { x: Math.max(24, Math.min(s.width - 24, x + Math.cos(angle) * (w / 2 + 26))), y: feet + 6 + Math.sin(angle) * 30 }
    })
    spots.forEach((at, i) => s.thing('menhir', i * 0.04, 0.95 - i * 0.04, (k) => ({ ...at, frame: k > 0.42 ? 3 : 0, tall: pop(k, 0.22), foot: true, alpha: fade(k, 0.85) }), 'back'))
    // All of them hold it together
    s.paint(0.34, 0.55, (b, k) => {
      const path = spots.map((at) => ({ x: at.x, y: at.y - 44 }))
      const shown = path.slice(0, 1 + Math.ceil(ease.out(span(k, 0, 0.4)) * (path.length - 1)))
      b.stroke(shown, '#2b6f4a', 6, 6, 0.8 * fade(k))
      b.stroke(shown, '#d8ff9a', 2, 2, fade(k))
    }, 'back')
    s.team.forEach((mate) => s.paint(0.4, 0.4, (b, k) => b.hoop(mate.x, mate.feet, 10 + ease.out(k) * 28, '#d8ff9a', 3, 1 - k, 0.26), 'back'))
  },
  crystalResonance: (s) => {
    const shades = [['#7a4fd0', '#d9c2ff'], ['#c98a1a', '#fff0b8'], ['#5b3aa8', '#ffffff']] as const
    const line = [...s.team].sort((a, b) => a.x - b.x)
    line.forEach((mate, i) => {
      range(5).forEach((j) => s.paint(i * 0.09 + j * 0.02, 0.8 - i * 0.05, (b, k) => {
        const [x, high] = [mate.x + (j - 2) * 15, (24 + luck(j + i * 5) * 26) * pop(k, 0.25)]
        if (high < 4) return
        const [deep, light] = shades[(i + j) % 3]!
        const lean = (j - 2) * 4
        b.poly([{ x: x - 6, y: mate.feet + 6 }, { x: x - 5 + lean, y: mate.feet + 6 - high * 0.75 }, { x: x + lean, y: mate.feet + 6 - high }, { x: x + 5 + lean, y: mate.feet + 6 - high * 0.75 }, { x: x + 6, y: mate.feet + 6 }], deep, fade(k))
        b.poly([{ x: x - 4, y: mate.feet + 5 }, { x: x - 3 + lean, y: mate.feet + 6 - high * 0.72 }, { x: x + lean, y: mate.feet + 8 - high }, { x: x - 1, y: mate.feet + 5 }], light, fade(k))
      }))
      // Each one sets off the next
      s.paint(0.2 + i * 0.11, 0.42, (b, k) => b.hoop(mate.x, mate.y, 12 + ease.out(k) * 44, i % 2 ? '#fff0b8' : '#d9c2ff', 3, 1 - k), 'back')
    })
  },
  guidingBeam: (s) => {
    const lamp = over(s.me, -12)
    const goal = Math.atan2(s.target.y - lamp.y, s.target.x - lamp.x)
    const far = Math.hypot(s.target.x - lamp.x, s.target.y - lamp.y)
    s.paint(0, 0.7, (b, k) => {
      const angle = goal - s.ahead * 1.1 * (1 - ease.out(span(k, 0, 0.42)))
      const end = { x: lamp.x + Math.cos(angle) * far * 1.04, y: lamp.y + Math.sin(angle) * far * 1.04 }
      b.ray(lamp, end, 5, 40, '#ffe69a', 0.4 * fade(k, 0.7))
      b.ray(lamp, end, 3, 25, '#fff6cf', 0.55 * fade(k, 0.7))
      b.disc(lamp.x, lamp.y, 10, '#ffffff', fade(k, 0.7))
    })
    // Marked, for all to see
    s.paint(0.32, 0.5, (b, k) => range(2).forEach((i) => b.hoop(s.target.x, s.target.y, mix(58, 32 - i * 11, ease.out(span(k, 0, 0.5))), i ? '#ffffff' : '#ffb02e', 3, fade(k))))
  },
  specialDelivery: (s) => {
    const goal = { ...s.target, y: s.target.y - 6 }
    s.paint(0, 0.3, (b, k) => range(5).forEach((i) => {
      const at = between(s.me, goal, Math.max(0, ease.both(k) - 0.07 * (i + 1)), 16)
      b.disc(at.x, at.y, 4 - i * 0.6, '#ffd9e4', 0.8 - i * 0.14)
    }))
    s.thing('envelope', 0, 0.3, (k) => ({ ...between(s.me, goal, ease.both(k), 16), turn: Math.sin(k * 14) * 0.04, wide: 1.4, tall: 1.4 }))
    range(7).forEach((i) => s.thing('heart', 0.3 + luck(i) * 0.06, 0.62, (k) => {
      const angle = (i / 7) * TURN
      return { x: goal.x + Math.cos(angle) * 40 * ease.out(k), y: goal.y + Math.sin(angle) * 26 * ease.out(k) - 30 * k, frame: Math.floor(k * 6) % 3, alpha: fade(k, 0.6) }
    }))
    s.burst(0.32, s.target, drift('petal', { count: 8 }), ['#ff7fa0', '#ffd9e4', '#ffffff'])
  },
}
