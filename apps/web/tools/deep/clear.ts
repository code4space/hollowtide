// Names whatever is painted over the plates while nobody moves, needs the web server to run
// Usage: node tools/deep/clear.ts ["<query>" ...]
import { chromium } from '@playwright/test'

const STATES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'id=harrowhull&tell=anchorDrop', 'id=harrowhull&phase=2&tell=haulIn', 'id=harrowhull&phase=3', 'id=harrowhull&phase=3&tell=everybodyUnder',
  'id=axolullaby&tell=goodNight', 'id=axolullaby&phase=2', 'id=axolullaby&phase=3&tell=goodNight',
  'id=fugurnace', 'id=fugurnace&phase=2&tell=glassStorm', 'id=fugurnace&phase=3',
  'id=tempesteel', 'id=tempesteel&phase=2', 'id=tempesteel&phase=3',
  'id=horologgerhead', 'id=horologgerhead&phase=2', 'id=horologgerhead&phase=3',
]
const SIZES = [[1440, 900], [1000, 700], [768, 1024], [812, 375], [667, 375], [375, 812], [375, 667]] as const
const BASE = process.env.WEB_URL ?? 'http://localhost:5335'

// Empty sheets over the whole stage, for sparks, numbers and hints
const CLEAR = ['flash', 'stage-helpers', 'popups', 'fx']
function overPlates(clear: string[]): string[] {
  const found = new Set<string>()
  for (const plate of document.querySelectorAll('.plate')) {
    const { left, top, width, height } = plate.getBoundingClientRect()
    for (let x = 4; x < width; x += 8) for (let y = 4; y < height; y += 6) {
      for (const one of document.elementsFromPoint(left + x, top + y)) {
        if (plate.contains(one)) break
        const name = one.getAttribute('class')?.split(' ')[0] || one.parentElement!.className
        if (!clear.includes(name)) found.add(`${name} over ${plate.querySelector('.plate-title')?.textContent}`)
      }
    }
  }
  return [...found]
}

const browser = await chromium.launch()
const page = await browser.newPage()
let covered = 0
for (const state of STATES) {
  await page.goto(`${BASE}/tools/deep/index.html?${state}`)
  await page.waitForSelector('.battle [data-loading="false"]', { timeout: 60_000 })
  await page.addStyleTag({ content: '* { pointer-events: auto !important }' })
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(500)
    const over = await page.evaluate(overPlates, CLEAR)
    covered += over.length
    if (over.length) console.log(`${state} ${width}x${height}: ${over.join(', ')}`)
  }
}
console.log(covered ? `${covered} plates are covered` : `Every plate is clear, ${STATES.length} states at ${SIZES.length} sizes`)
process.exitCode = covered ? 1 : 0
await browser.close()
