// Pictures of a Familiar that grows, needs the web server to run
// Usage: node tools/growth/shoot.ts <file.png> "<query>" [size] [steps]
// In Git Bash put MSYS_NO_PATHCONV=1 before it, or a path at the end is rewritten
// Sizes: wide 1440x900, full 1920x1080, tablet, phone, flat, or 1000x700
// Steps, one after another: click:<testid>, press:<key>, wait:<ms>, see:<testid>, scroll:<testid>, film:<ms>:<pictures>, shot:<label>, whole
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const [file = 'growth.png', query = '', size = 'wide', ...steps] = process.argv.slice(2)
const SIZES: Record<string, [number, number]> = { wide: [1440, 900], full: [1920, 1080], tablet: [768, 1024], phone: [375, 812], flat: [812, 375] }
const [width, height] = SIZES[size] ?? size.split('x').map(Number) as [number, number]
const BASE = process.env.WEB_URL ?? 'http://localhost:5348'
const COLUMNS = Number(process.env.COLUMNS ?? 4)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.DENSITY ?? (size === 'phone' ? 2 : 1)), hasTouch: size === 'phone', reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' })
page.on('pageerror', (error) => console.log('PROBLEM', error.message))
page.on('console', (line) => { if (line.type() === 'error') console.log('CONSOLE', line.text().slice(0, 300)) })
// Until these two are painted, somebody else stands in
for (const [missing, other] of [['breadnought', 'dolmenace'], ['telescopard', 'requimoth']] as const) {
  await page.route(`**/creatures/${missing}/**`, (route) => route.continue({ url: route.request().url().replace(`/${missing}/`, `/${other}/`) }))
}
await page.goto(`${BASE}/tools/growth/index.html?${query}`)
await page.waitForSelector('[data-testid^="screen-"]', { timeout: 90_000 })
await page.waitForLoadState('networkidle')
await page.waitForTimeout(700)

const shots: { label: string; data: Buffer }[] = []
const shoot = async (label: string, fullPage = false) => { shots.push({ label, data: await page.screenshot({ type: 'png', fullPage }) }) }
for (const step of steps) {
  const [what = '', ...rest] = step.split(':')
  const words = rest.join(':')
  if (what === 'click') await page.getByTestId(words).first().click()
  if (what === 'press') await page.keyboard.press(words)
  if (what === 'wait') await page.waitForTimeout(Number(words))
  if (what === 'see') await page.getByTestId(words).first().waitFor({ timeout: 30_000 })
  if (what === 'scroll') await page.getByTestId(words).first().evaluate((element) => element.scrollIntoView({ block: 'center' }))
  if (what === 'shot') await shoot(words)
  if (what === 'whole') await shoot(words, true)
  if (what === 'film') {
    const [ms = 2000, count = 8] = rest.map(Number)
    const began = Date.now()
    for (let i = 0; i < count; i++) {
      await page.waitForTimeout(Math.max(0, began + (ms * i) / count - Date.now()))
      await shoot(`${Date.now() - began}`)
    }
  }
}
if (!shots.length) await shoot('')

if (shots.length === 1) writeFileSync(file, shots[0]!.data)
else {
  const share = Number(process.env.SHARE ?? 0.45)
  const sheet = await browser.newPage({ viewport: { width: Math.round(width * share * COLUMNS), height: 400 } })
  const cells = shots.map(({ label, data }) => `<div style="position:relative"><img src="data:image/png;base64,${data.toString('base64')}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:3px;background:#000a">${label}</b></div>`)
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${COLUMNS},1fr);gap:3px;font:12px sans-serif;color:#fff;align-items:start">${cells.join('')}</body>`)
  await sheet.screenshot({ path: file, fullPage: true })
}
await browser.close()
