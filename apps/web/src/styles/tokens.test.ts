import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/styles/tokens.css', 'utf8')

const luminance = (hex: string) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(full.slice(at, at + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

const token = (name: string) => new RegExp(`${name}: (#[0-9a-f]+);`, 'i').exec(css)![1]!

describe('contrast tokens', () => {
  it('keeps element badges readable', () => {
    const rows = [...css.matchAll(/data-element='(\w+)'\] \{ --el-bg: (#\w+);.*?--el-ink: (#\w+);/g)]
    expect(rows).toHaveLength(10)
    for (const [, element, background, ink] of rows) {
      expect(contrast(background!, ink!), element).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps rarity tiles readable', () => {
    const rows = [...css.matchAll(/data-tier='(\d)'\].*?--rarity-ink: (#\w+);/g)]
    expect(rows).toHaveLength(8)
    for (const [, tier, ink] of rows) {
      expect(contrast(token(`--rarity-${tier}`), ink!), `tier ${tier}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps button and text pairs readable', () => {
    const white = '#ffffff'
    for (const name of ['--c-coral', '--c-wood', '--c-leaf', '--c-tide', '--c-plum', '--c-night-soft']) {
      expect(contrast(token(name), white), name).toBeGreaterThanOrEqual(4.5)
    }
    for (const name of ['--c-muted', '--c-coral', '--c-tide', '--c-ink']) {
      expect(contrast(token(name), token('--c-paper')), name).toBeGreaterThanOrEqual(4.5)
    }
    for (const name of ['--c-night-text', '--c-night-muted', '--c-brass']) {
      expect(contrast(token(name), token('--c-night')), name).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(token('--c-brass'), token('--c-ink'))).toBeGreaterThanOrEqual(4.5)
  })
})
