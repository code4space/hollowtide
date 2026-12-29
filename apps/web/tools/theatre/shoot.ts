// Contact sheets of moves on the real stage, in slow motion
// Usage: node tools/theatre/shoot.ts <folder> <plays> [wide|phone] [moments]
// CALM=1 asks for reduced motion
// OVERVIEW=<name> puts all plays on one sheet, a row each
// Plays: Name, Name:1 (as a foe), Name:boss, Name:fall, Name@skillId, or all
// Also Name:order=press, Name:helper=swarm, Name:blow=tide, Name:habit=hothead, Name:later=ember and Name:end=won, or with 1 as in Name:1:order=press
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser } from '@playwright/test'
import { createServer } from 'vite'

const [folder = 'node_modules/.cache/theatre', plays = 'all', shape = 'wide', moments = '12'] = process.argv.slice(2)
const PORT = Number(process.env.THEATRE_PORT ?? 5390)
const AT_ONCE = Number(process.env.AT_ONCE ?? 3)
// Slow enough to take a picture of every moment
const SLOW = Number(process.env.SLOW ?? 7)
const SIZE = shape === 'phone' ? { width: 390, height: 760 } : { width: 1280, height: 720 }
// Name of one shared sheet, a row for every play
const OVERVIEW = process.env.OVERVIEW
const COLUMNS = shape === 'phone' ? 6 : 4

const { ROSTER } = await import('../../../api/src/content/roster.ts') as { ROSTER: { name: string; source: string }[] }
const wanted = plays === 'all' ? ROSTER.map(({ name, source }) => (source === 'warden' ? `${name}:boss` : name)) : plays.split(',')

function addressOf(play: string) {
  const [who = '', skill] = play.split('@')
  const [name = '', ...ways] = who.split(':')
  const way = ways.find((one) => !one.includes('='))
  const staged = Object.fromEntries(ways.filter((one) => one.includes('=')).map((one) => one.split('=')))
  const query = new URLSearchParams({ name, ...staged, ...(skill && { skill }), ...(way === '1' && { side: '1' }), ...(way === 'boss' && { side: '1', boss: '' }), ...(way === 'fall' && { fall: '' }), ...(way === 'fall1' && { side: '1', fall: '' }) })
  return `http://localhost:${PORT}/tools/theatre/index.html?${query}`
}

// Runs every clock of the page slower
const slowed = (rate: number) => {
  const [now, wait, frame] = [performance.now.bind(performance), window.setTimeout.bind(window), window.requestAnimationFrame.bind(window)]
  performance.now = () => now() / rate
  window.setTimeout = ((task: TimerHandler, ms = 0, ...rest: unknown[]) => wait(task, ms * rate, ...rest)) as typeof window.setTimeout
  // The browser slows its own clock already
  window.requestAnimationFrame = (task) => frame(() => task(performance.now()))
}

interface Shot { at: number; data: string }

const pictureOf = ({ at, data }: Shot, label = '') => `<div style="position:relative"><img src="data:image/jpeg;base64,${data}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:3px">${label} ${Math.round(at)}</b></div>`

async function print(browser: Browser, name: string, columns: number, pictures: string[]) {
  const sheet = await browser.newPage({ viewport: { width: Math.round(SIZE.width * columns * 0.4), height: 400 } })
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${columns},1fr);gap:3px;font:12px sans-serif;color:#fff">${pictures.join('')}</body>`)
  await sheet.screenshot({ path: path.join(folder, `${name}.jpg`), type: 'jpeg', quality: 82, fullPage: true })
  await sheet.close()
}

const spread = (shots: Shot[], count: number, from = 0, to = 1) =>
  Array.from({ length: count }, (_, i) => shots[Math.round((from + ((to - from) * i) / Math.max(1, count - 1)) * (shots.length - 1))]!)

async function record(browser: Browser, play: string) {
  const page = await browser.newPage({ viewport: SIZE, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' })
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  await page.addInitScript(slowed, SLOW)
  const session = await page.context().newCDPSession(page)
  await session.send('Animation.enable')
  await session.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW })
  await page.goto(addressOf(play))
  const failed = new Promise<never>((_, fail) => page.once('pageerror', fail))
  failed.catch(() => {})
  await Promise.race([failed, page.waitForSelector('[data-testid="theatre"] [data-loading="false"], [data-testid="theatre"][data-over]')])
  const shots: Shot[] = []
  const began = Date.now()
  while (Date.now() - began < 9000 * SLOW) {
    const at = (Date.now() - began) / SLOW
    shots.push({ at, data: (await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64') })
    if (await page.locator('[data-over]').count()) break
    await new Promise((done) => setTimeout(done, 60))
  }
  await page.close()
  console.log(`${play}: ${Math.round(shots.at(-1)!.at)} ms, ${shots.length} pictures${problems.length ? `, PROBLEMS ${problems.join(' | ')}` : ''}`)
  return shots
}

// One sheet for a play, or one row in a shared sheet
const rows = new Map<string, string[]>()
async function shoot(browser: Browser, play: string) {
  const shots = await record(browser, play)
  if (OVERVIEW) rows.set(play, spread(shots, COLUMNS, 0.25, 0.85).map((shot) => pictureOf(shot, play)))
  else await print(browser, play.replace(/[:@=]/g, '-'), COLUMNS, spread(shots, Math.min(Number(moments), shots.length)).map((shot) => pictureOf(shot)))
}

mkdirSync(folder, { recursive: true })
const server = await createServer({ server: { port: PORT, strictPort: true, hmr: false, watch: null }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch()
const queue = [...wanted]
await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
  for (let play = queue.shift(); play; play = queue.shift()) await shoot(browser, play).catch((error: Error) => console.log(`${play}: FAILED ${error.message}`))
}))
if (OVERVIEW) await print(browser, OVERVIEW, COLUMNS, wanted.flatMap((play) => rows.get(play) ?? []))
await browser.close()
await server.close()
process.exit(0)
