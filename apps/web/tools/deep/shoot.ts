// Pictures of a fight with a Sleeper, needs the web server to run
// Usage: node tools/deep/shoot.ts <file.png> "<query>" [size] [steps]
// Sizes: wide 1440x900, full 1920x1080, tablet, phone, flat, or 1000x700
// Steps, one after another: smart, until:<move>, next:<event>, act:{"type":"defend"}, film:<ms>:<pictures>, wait:<ms>, see:<words on screen>, press:<key>, click:<testid>, shot
import { writeFileSync } from 'node:fs'
import { chromium, type Page } from '@playwright/test'

const [file = 'deep.png', query = '', size = 'wide', ...steps] = process.argv.slice(2)
const SIZES: Record<string, [number, number]> = { wide: [1440, 900], full: [1920, 1080], tablet: [768, 1024], phone: [375, 812], flat: [812, 375] }
const [width, height] = SIZES[size] ?? size.split('x').map(Number) as [number, number]
const BASE = process.env.WEB_URL ?? 'http://localhost:5335'
const COLUMNS = Number(process.env.COLUMNS ?? 4)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(process.env.DENSITY ?? (size === 'phone' ? 2 : 1)), hasTouch: size === 'phone', reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' })
page.on('pageerror', (error) => console.log('PROBLEM', error.message))
page.on('console', (line) => { if (line.type() === 'error') console.log('CONSOLE', line.text().slice(0, 300)) })
await page.goto(`${BASE}/tools/deep/index.html?${query}`)
await page.waitForSelector('.battle [data-loading="false"]', { timeout: 60_000 })

const shots: { label: string; data: Buffer }[] = []
const shoot = async (page: Page, label: string) => { shots.push({ label, data: await page.screenshot({ type: 'png' }) }) }
// Playing starts a moment after the action
const rests = async () => {
  await page.waitForTimeout(150)
  await page.waitForFunction(() => !window.deep.playing(), undefined, { timeout: 60_000 })
}
if (!query.includes('open')) await page.waitForTimeout(700)
for (const step of steps) {
  const [what = '', ...rest] = step.split(':')
  const words = rest.join(':')
  if (what === 'smart') await page.evaluate(() => window.deep.smart())
  if (what === 'act') await page.evaluate((action) => window.deep.act(JSON.parse(action)), words)
  if (what === 'until') await page.evaluate((move) => window.deep.until(move), words)
  if (what === 'next') await page.evaluate((kind) => window.deep.next(kind), words)
  if (what === 'wait') await page.waitForTimeout(Number(words))
  if (what === 'rest') await rests()
  if (what === 'see') await page.getByText(words).first().waitFor({ timeout: 20_000 })
  if (what === 'press') await page.keyboard.press(words)
  if (what === 'click') await page.getByTestId(words).click()
  if (what === 'shot') await shoot(page, words)
  if (what === 'film') {
    const [ms = 2000, count = 8] = rest.map(Number)
    const began = Date.now()
    for (let i = 0; i < count; i++) {
      await page.waitForTimeout(Math.max(0, began + (ms * i) / count - Date.now()))
      await shoot(page, `${Date.now() - began}`)
    }
  }
}
if (!shots.length) await shoot(page, '')

if (shots.length === 1) writeFileSync(file, shots[0]!.data)
else {
  const share = Number(process.env.SHARE ?? 0.45)
  const sheet = await browser.newPage({ viewport: { width: Math.round(width * share * COLUMNS), height: 400 } })
  const cells = shots.map(({ label, data }) => `<div style="position:relative"><img src="data:image/png;base64,${data.toString('base64')}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:3px">${label}</b></div>`)
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${COLUMNS},1fr);gap:3px;font:12px sans-serif;color:#fff">${cells.join('')}</body>`)
  await sheet.screenshot({ path: file, fullPage: true })
}
await browser.close()
