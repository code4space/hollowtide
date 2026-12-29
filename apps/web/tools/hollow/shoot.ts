// Contact sheets of a hollow, moment by moment
// Usage: node tools/hollow/shoot.ts <folder> <place> <films> [wide|phone|low|large|vast|cinema|tablet|small]
// Films: wait, shadows:Floeling+Lurelet:3, shadows:Floeling+Lurelet:3:called, call, call=reed, reveal:Borealynx, reveal:Dewmote:known, guest:Hollowulf, rings:Lurelet, decide:Hollowulf, refuse:Dewmote, leave:Dewmote:shy, join:Borealynx, cost:Borealynx
// CALM=1 asks for reduced motion. EACH=1 saves every picture as a file of its own. PRINTS=1 writes what every dot was, to compare two states of the code
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser, type Page } from '@playwright/test'
import { createServer } from 'vite'

const [folder = 'node_modules/.cache/hollow', place = 'glade', films = 'wait', shape = 'wide'] = process.argv.slice(2)
const PORT = Number(process.env.HOLLOW_PORT ?? 5346)
const SIZES = { wide: [1280, 720], phone: [375, 720], low: [780, 360], large: [1920, 1080], vast: [2160, 1290], cinema: [3440, 1440], tablet: [820, 1180], small: [320, 568] } as const
const [width, height] = SIZES[shape as keyof typeof SIZES]
const COLUMNS = height > width ? 6 : 3
const NATURES = ['sleepy', 'shy', 'playful', 'mischievous', 'curious', 'protective', 'affectionate']

type Order = [method: string, ...words: unknown[]]
// Orders are given at their second, then pictures are taken
interface Film { names: string[]; orders: { at: number; order: Order }[]; shots: number[] }
const even = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => from + ((to - from) * i) / Math.max(1, count - 1))

const ENTERS = 0.6
const lengthOf = (page: Page, tier: number, known: boolean, grown: boolean) => page.evaluate(async ([tier, known, grown]) => {
  const { scriptFor } = await import('/src/features/gacha/show/script.ts' as string)
  return scriptFor({ tier, fresh: !known, grown })
}, [tier, known, grown] as const)

async function filmOf(page: Page, film: string): Promise<Film> {
  const [head = '', name = '', ...marks] = film.split(':')
  const [what, lure = null] = head.split('=')
  const who = { name, known: marks.includes('known'), trail: marks.includes('trail'), nature: marks.find((mark) => NATURES.includes(mark)), grown: marks.includes('grown') ? 24 : undefined }
  const names = name ? name.split('+') : []
  // Both circle, then the first one is called
  if (what === 'shadows') {
    const tier = Number(marks[0] ?? 3)
    const shows: Order = ['shadows', names, tier]
    const waits = { names, orders: [{ at: 0, order: ['host', null] as Order }, { at: 0.2, order: shows }], shots: even(0.7, 5.2, COLUMNS * 2) }
    return marks.includes('called') ? { ...waits, orders: [...waits.orders, { at: 3, order: ['reveal', { name: names[0] }] }], shots: even(2.9, 6, COLUMNS * 3) } : waits
  }
  const here = { at: 0, order: ['host', who] as Order }
  const charm = 'reed'
  if (what === 'wait') return { names, orders: [{ at: 0, order: ['host', null] }, { at: 0, order: ['finding', true] }, ...even(4, 5, 30).map((at, i) => ({ at, order: ['point', [width * (0.24 + i * 0.012), height * 0.7]] as Order }))], shots: even(1, 9, COLUMNS * 2) }
  if (what === 'call') return { names, orders: [{ at: 0, order: ['host', name ? who : null] }, { at: 1, order: ['call', lure] }], shots: even(1.1, 3.4, COLUMNS * 2) }
  if (what === 'guest') return { names, orders: [here], shots: even(1, 4, COLUMNS) }
  if (what === 'reveal') {
    const tier = await page.evaluate((name) => window.troupe.guest({ name }).species.tier, name)
    const { hint, told, turned, mirror, entrance: { shape, leap, land }, named, end } = await lengthOf(page, tier, who.known, who.grown !== undefined)
    const moments = [told * 0.35, hint + 0.05, told + 0.02, ...even(told, turned, tier > 7 ? 9 : tier > 6 ? 5 : 3).slice(1), ...(mirror === null ? [] : even(mirror + 0.2, shape, 5)), (shape + leap) / 2, ...even(leap, land, tier > 5 ? 9 : 6), land + 0.12, named + 0.1, end + 0.6, end + 3]
    return { names, orders: [{ at: 0, order: ['call', null] }, { at: ENTERS, order: ['reveal', who] }], shots: moments.map((at) => ENTERS + at) }
  }
  if (what === 'bait') return { names, orders: [here, { at: 0.5, order: ['bait', who, charm] }], shots: even(0.6, 1.4, COLUMNS) }
  if (what === 'rings') return { names, orders: [here, { at: 0.3, order: ['bait', who, charm] }, { at: 0.9, order: ['approach', who, charm, ['perfect', 'good', 'startled', 'perfect']] }], shots: even(1.2, 6.6, COLUMNS * 4) }
  const asked = [here, { at: 0.3, order: ['decide', who, charm] as Order }]
  if (what === 'decide') return { names, orders: asked, shots: even(0.5, 3.6, COLUMNS * 2) }
  const answered = (how: string) => [...asked, { at: 0.4, order: ['answer', who, charm, how] as Order }]
  if (what === 'refuse') return { names, orders: answered('refuses'), shots: even(1.2, 5, COLUMNS * 2) }
  if (what === 'leave') return { names, orders: answered('leaves'), shots: even(1.2, 8, COLUMNS * 3) }
  if (what === 'join') return { names, orders: answered('joins'), shots: even(1.2, 11, COLUMNS * 4) }
  throw new Error(`Nobody plays ${film}`)
}

interface Picture { at: number; data: string }
const cellOf = ({ at, data }: Picture) => `<div style="position:relative"><img src="data:image/png;base64,${data}" style="width:100%;display:block"><b style="position:absolute;left:4px;bottom:3px;text-shadow:0 0 3px #000">${at.toFixed(2)}</b></div>`

async function print(browser: Browser, name: string, pictures: Picture[]) {
  const sheet = await browser.newPage({ viewport: { width: Math.min(1920, Math.round(width * COLUMNS * 0.55)), height: 400 } })
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${COLUMNS},1fr);gap:3px;font:13px sans-serif;color:#fff">${pictures.map(cellOf).join('')}</body>`)
  await sheet.screenshot({ path: path.join(folder, `${name}.jpg`), type: 'jpeg', quality: 86, fullPage: true })
  await sheet.close()
}

// What was painted, and how close the page looked at it
const printOf = async (page: Page) => {
  const [dots, shot] = await page.evaluate(() => { const canvas = document.querySelector('canvas')!; return [canvas.toDataURL(), canvas.style.transform] })
  return `${createHash('sha1').update(dots!).digest('hex')} ${shot}`
}

async function open(browser: Browser) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' })
  page.on('pageerror', (error) => console.log(`PROBLEM ${error.message}`))
  page.on('console', (line) => { if (line.type() === 'error') console.log(`SAYS ${line.text()}`) })
  await page.goto(`http://localhost:${PORT}/tools/hollow/index.html?place=${place}`)
  // Its own way of waiting needs frames
  await page.waitForFunction(() => window.troupe?.scene, undefined, { polling: 50 })
  return page
}
const obey = (page: Page, [method, ...words]: Order) => page.evaluate(([method, words]) => (window.troupe as unknown as Record<string, (...words: unknown[]) => unknown>)[method]!(...words), [method, words] as const)

async function shoot(browser: Browser, film: string) {
  const page = await open(browser)
  if (film.startsWith('cost')) return void await weigh(page, film)
  const { names, orders, shots } = await filmOf(page, film)
  await obey(page, ['ready', names])
  await page.evaluate(() => { window.reseed() })
  const pictures: Picture[] = []
  const prints: string[] = []
  const moments = [...orders.map((order) => ({ ...order, shot: false })), ...shots.map((at) => ({ at, order: null, shot: true }))].sort((a, b) => a.at - b.at)
  let now = 0
  for (const { at, order } of moments) {
    if (at > now) await page.evaluate((seconds) => window.advance(seconds), at - now)
    now = at
    if (order) {
      await obey(page, order)
      // Pictures that are asked for on the way
      await page.waitForTimeout(120)
      continue
    }
    if (process.env.PRINTS) prints.push(`${at.toFixed(2)} ${await printOf(page)}`)
    pictures.push({ at, data: (await page.screenshot()).toString('base64') })
  }
  const name = `${place}-${film.replace(/[:=]/g, '-')}-${shape}${process.env.CALM ? '-calm' : ''}`
  if (process.env.PRINTS) writeFileSync(path.join(folder, `${name}.txt`), prints.join('\n'))
  if (process.env.EACH) for (const { at, data } of pictures) writeFileSync(path.join(folder, `${name}-${at.toFixed(2)}.png`), Buffer.from(data, 'base64'))
  await print(browser, name, pictures)
  await page.close()
  console.log(`${name}: ${pictures.length} pictures`)
}

// Every part of a visit, and how long its frames take
async function weigh(page: Page, film: string) {
  const who = { name: film.split(':')[1] ?? 'Borealynx' }
  await obey(page, ['ready', [who.name]])
  const parts: [string, number, Order][] = [
    ['wait', 0, ['host', null]], ['call', 0.2, ['call', null]], ['reveal, dark', 2.4, ['reveal', who]], ['reveal, turned', 3, ['ready', []]], ['reveal, way', 3, ['ready', []]], ['guest', 6, ['ready', []]],
    ['rings', 1.6, ['approach', who, 'reed', ['perfect', 'good', 'perfect']]], ['decide', 0.4, ['decide', who, 'reed']],
  ]
  for (const [name, wait, order] of parts) {
    await obey(page, order)
    await page.waitForTimeout(150)
    if (wait) await page.evaluate((seconds) => window.advance(seconds), wait)
    const [own, whole] = await page.evaluate(() => [window.troupe.cost(25, false), window.troupe.cost(25, true)])
    console.log(`${shape} ${name}: ${own!.middle.toFixed(1)} ms of its own, slowest ${own!.slow.toFixed(1)}. Painted without a graphics card ${whole!.middle.toFixed(1)} ms`)
  }
  await page.close()
}

mkdirSync(folder, { recursive: true })
const stand = path.resolve(import.meta.dirname, 'vitest.ts')
const server = await createServer({ server: { port: PORT, strictPort: true, hmr: false, watch: null }, resolve: { alias: { vitest: stand } }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch()
for (const film of films.split(',')) await shoot(browser, film).catch((error: Error) => console.log(`${film}: FAILED ${error.message}`))
await browser.close()
await server.close()
process.exit(0)
