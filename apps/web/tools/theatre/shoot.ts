// Contact sheets of moves on the real stage, in slow motion
// Usage: node tools/theatre/shoot.ts <folder> <plays> [wide|phone] [moments]
// Plays: Name, Name:1 (as a foe), Name:boss, Name:fall, Name@skillId, or all
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser } from '@playwright/test'
import { createServer } from 'vite'

const [folder = 'node_modules/.cache/theatre', plays = 'all', shape = 'wide', moments = '12'] = process.argv.slice(2)
const PORT = Number(process.env.THEATRE_PORT ?? 5390)
const AT_ONCE = Number(process.env.AT_ONCE ?? 3)
// Slow enough to take a picture of every moment
const SLOW = 7
const SIZE = shape === 'phone' ? { width: 390, height: 760 } : { width: 1280, height: 720 }
const COLUMNS = shape === 'phone' ? 6 : 4

const { ROSTER } = await import('../../../api/src/content/roster.ts') as { ROSTER: { name: string; source: string }[] }
const wanted = plays === 'all' ? ROSTER.map(({ name, source }) => (source === 'warden' ? `${name}:boss` : name)) : plays.split(',')

function addressOf(play: string) {
  const [who = '', skill] = play.split('@')
  const [name = '', way] = who.split(':')
  const query = new URLSearchParams({ name, ...(skill && { skill }), ...(way === '1' && { side: '1' }), ...(way === 'boss' && { side: '1', boss: '' }), ...(way === 'fall' && { fall: '' }), ...(way === 'fall1' && { side: '1', fall: '' }) })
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

async function shoot(browser: Browser, play: string) {
  const page = await browser.newPage({ viewport: SIZE })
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
  const shots: { at: number; data: string }[] = []
  const began = Date.now()
  while (Date.now() - began < 9000 * SLOW) {
    const at = (Date.now() - began) / SLOW
    shots.push({ at, data: (await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64') })
    if (await page.locator('[data-over]').count()) break
    await new Promise((done) => setTimeout(done, 60))
  }
  const count = Math.min(Number(moments), shots.length)
  const picked = Array.from({ length: count }, (_, i) => shots[Math.round((i * (shots.length - 1)) / Math.max(1, count - 1))]!)
  await page.close()

  const sheet = await browser.newPage({ viewport: { width: Math.round(SIZE.width * COLUMNS * 0.4), height: 400 } })
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${COLUMNS},1fr);gap:3px;font:12px sans-serif;color:#fff">${picked.map(({ at, data }) => `<div style="position:relative"><img src="data:image/jpeg;base64,${data}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:3px">${Math.round(at)}</b></div>`).join('')}</body>`)
  await sheet.screenshot({ path: path.join(folder, `${play.replace(/[:@]/g, '-')}.jpg`), type: 'jpeg', quality: 82, fullPage: true })
  await sheet.close()
  return `${play}: ${Math.round(shots.at(-1)!.at)} ms, ${shots.length} pictures${problems.length ? `, PROBLEMS ${problems.join(' | ')}` : ''}`
}

mkdirSync(folder, { recursive: true })
const server = await createServer({ server: { port: PORT, strictPort: true, hmr: false, watch: null }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch()
const queue = [...wanted]
await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
  for (let play = queue.shift(); play; play = queue.shift()) console.log(await shoot(browser, play).catch((error: Error) => `${play}: FAILED ${error.message}`))
}))
await browser.close()
await server.close()
process.exit(0)
