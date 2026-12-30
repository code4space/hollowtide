// Pictures of teams, the first mate and the vows, in the real app
// Usage: node --import tsx tools/crew/shoot.ts <scene,scene|all> [phone,flat,desktop] [folder]
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser, type Page } from '@playwright/test'
import { createServer } from 'vite'
import { SCENES } from './scenes.ts'
import { gameServer } from './server.ts'

const PORT = Number(process.env.CREW_PORT ?? 5349)
const SIZES: Record<string, { width: number; height: number }> = { phone: { width: 375, height: 812 }, short: { width: 375, height: 667 }, flat: { width: 812, height: 375 }, desktop: { width: 1440, height: 900 } }
const [names = 'all', shapes = 'phone,flat,desktop', folder = 'node_modules/.cache/review'] = process.argv.slice(2)
const wanted = names === 'all' ? Object.keys(SCENES) : names.split(',')

async function shoot(browser: Browser, name: string, shape: string) {
  const scene = SCENES[name]
  if (!scene) throw new Error(`No scene ${name}`)
  const isDesktop = shape === 'desktop'
  const page = await browser.newPage({ viewport: SIZES[shape], deviceScaleFactor: isDesktop ? 1 : 2, hasTouch: !isDesktop, isMobile: !isDesktop, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' })
  page.on('pageerror', (error) => console.log('PROBLEM', name, shape, error.message))
  page.on('console', (line) => { if (line.type() === 'error' && !line.text().startsWith('Failed to load')) console.log('CONSOLE', name, shape, line.text().slice(0, 300)) })
  const server = gameServer(scene.fight)
  if (scene.fighting) server.open()
  await listen(page, server)
  await page.addInitScript((speed) => localStorage.setItem('game.settings', JSON.stringify({ battleSpeed: speed, muted: true })), scene.speed ?? '1x')
  await page.goto(`http://localhost:${PORT}${scene.at}`)
  let shots = 0
  const snap = async (label = '') => {
    shots += 1
    await page.screenshot({ path: path.join(folder, `${name}${label && `-${label}`}-${shape}.png`) })
  }
  try {
    await scene.steps(page, { snap, server, shape })
  } catch (error) {
    console.log('FAILED', name, shape, String(error).split('\n').slice(0, 6).join(' | '))
    await snap('failed')
  }
  if (!shots) await snap()
  await page.close()
}

async function listen(page: Page, server: ReturnType<typeof gameServer>) {
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const key = `${request.method()} ${url.pathname.replace('/api/', '')}`
    if (key === 'GET live') return route.abort()
    const body = request.postData() ? request.postDataJSON() as Record<string, unknown> : null
    const reply = server.answer(key, url.searchParams, body)
    if (reply === null) {
      console.log('NO ANSWER', key)
      return route.fulfill({ status: 404, json: { error: { code: 'x', message: `Nothing for ${key}` } } })
    }
    return route.fulfill({ json: reply as object })
  })
}

mkdirSync(folder, { recursive: true })
const vite = await createServer({ server: { port: PORT, strictPort: true, hmr: false, watch: null }, logLevel: 'error' })
await vite.listen()
const browser = await chromium.launch()
for (const name of wanted) for (const shape of shapes.split(',')) await shoot(browser, name, shape)
await browser.close()
await vite.close()
process.exit(0)
