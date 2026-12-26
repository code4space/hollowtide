import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const HERE = join(process.cwd(), 'src/features/battle')
const cssOf = (...files: string[]) => files.map((file) => readFileSync(join(HERE, file), 'utf8')).join('\n')

describe('the front of an arena', () => {
  afterEach(() => document.head.querySelectorAll('style').forEach((style) => style.remove()))
  const depthOf = (className: string, way?: string) => {
    const layer = document.body.appendChild(document.createElement('div'))
    layer.className = className
    if (way) layer.dataset.way = way
    const depth = Number(getComputedStyle(layer).zIndex)
    layer.remove()
    return depth
  }

  // Both stay for several turns
  it.each([['harrow-wave', 'waits', 'breaks'], ['lull-lids', 'heavy', 'closes']])('keeps %s below the plates while it %s', (layer, waits, strikes) => {
    const style = document.head.appendChild(document.createElement('style'))
    style.textContent = cssOf('stage/plate.css', 'boss/harrowhull/harrow.css', 'boss/axolullaby/lull.css')
    expect(depthOf(layer, waits)).toBeLessThan(depthOf('plate'))
    expect(depthOf(layer, strikes)).toBeGreaterThan(depthOf('plate'))
  })
})
