import { expect, test, type Page } from '@playwright/test'
import type { GachaState, OfferResult } from '@hollowtide/contracts'
import { catchWithMoonCharm, gladeRests, hammerSpace, hearAnswer, joinWithStarter, playRings, searchGlade, throwUntilCaught } from './game'

let problems: string[]
test.beforeEach(async ({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  await joinWithStarter(page)
  await page.goto('/encounter')
  await gladeRests(page)
})
test.afterEach(() => expect(problems).toEqual([]))

const nameOf = (page: Page) => page.getByTestId('encounter-card').getByRole('heading').innerText()
const drawsOf = async (page: Page) => Number.parseInt((await page.getByTestId('draw-count').textContent())!, 10)
const reply = (page: Page, path: string) => page.waitForResponse((response) => response.url().endsWith(`/gacha/${path}`))

async function layBait(page: Page, charm: string) {
  const laid = reply(page, 'approach')
  await page.getByTestId(`bait-${charm}`).click()
  return ((await (await laid).json()) as GachaState).encounter!
}

test('hasty clicks pay for one search and show who really came', async ({ page }) => {
  const before = await drawsOf(page)
  const drawn = reply(page, 'draw')
  const box = (await page.getByTestId('draw-next').boundingBox())!
  // Not counted, a busy computer clicks slower than a hand
  const until = Date.now() + 1000
  while (Date.now() < until) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(60)
  }
  const { encounter } = await (await drawn).json()
  await expect(page.getByTestId('encounter-card')).toBeVisible({ timeout: 20_000 })
  await gladeRests(page)
  expect(await nameOf(page)).toBe(encounter.species.name)
  expect(await drawsOf(page)).toBe(before - 1)
})

test('leaving and reloading in the middle loses and repeats nothing', async ({ page }) => {
  const before = await drawsOf(page)
  const drawn = reply(page, 'draw')
  await page.getByTestId('draw-next').click()
  const { encounter } = await (await drawn).json()
  await page.goBack()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
  await page.goForward()
  await expect(page.getByTestId('encounter-card')).toBeVisible({ timeout: 20_000 })
  expect(await nameOf(page)).toBe(encounter.species.name)
  await gladeRests(page)
  await page.reload()
  // Whoever was seen arriving just stands there
  await expect(page.getByTestId('encounter-card')).toBeVisible({ timeout: 4000 })
  expect(await nameOf(page)).toBe(encounter.species.name)
  expect(await drawsOf(page)).toBe(before - 1)
})

test('a steady hand is worth more than none, and page and server agree', async ({ page }) => {
  await searchGlade(page)
  const guest = await layBait(page, 'reed')
  const answered = reply(page, 'offer')
  await playRings(page, guest.approach!.rings)
  const { quality, touches, caught, chance } = (await (await answered).json()) as OfferResult
  expect(touches).not.toContain('missed')
  expect(quality).toBeGreaterThanOrEqual(50)
  expect(chance).toBeGreaterThan(guest.chances.reed.least - 0.1)
  await hearAnswer(page)
  await expect(page.getByTestId('throw-result')).toHaveAttribute('data-caught', String(caught))
  await expect(page.getByTestId('throw-result')).toContainText(`${chance}%`)
})

test('an approach that was left keeps its bait and starts from the first ring', async ({ page }) => {
  await searchGlade(page)
  const { approach } = await layBait(page, 'reed')
  await expect(page.getByTestId('approach-stage')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('bait-out')).toBeVisible()
  await expect(page.getByTestId('draw-next')).toHaveCount(0)
  await gladeRests(page)
  const answered = reply(page, 'offer')
  await page.getByTestId('go-on').click()
  await playRings(page, approach!.rings)
  expect(((await (await answered).json()) as OfferResult).touches).not.toContain('missed')
  await hearAnswer(page)
})

test('the first ring of all explains itself, waits, and counts for nothing', async ({ page }) => {
  await searchGlade(page)
  await page.evaluate(() => localStorage.removeItem('glade.learnt'))
  const { approach } = await layBait(page, 'reed')
  const lesson = page.getByTestId('approach-lesson')
  await expect(lesson).toHaveAttribute('data-say', 'watch')
  // Too early is no harm
  await page.getByTestId('approach-stage').click()
  await expect(lesson).toHaveAttribute('data-say', 'early')
  await expect(lesson).toHaveAttribute('data-say', 'now')
  await page.getByTestId('approach-stage').click()
  await expect(lesson).toHaveAttribute('data-say', 'well')
  const answered = reply(page, 'offer')
  await playRings(page, approach!.rings)
  expect(((await (await answered).json()) as OfferResult).touches).not.toContain('missed')
  expect(await page.evaluate(() => localStorage.getItem('glade.learnt'))).toContain('touch')
})

test('an approach can be played with one key', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Needs a keyboard')
  await page.keyboard.press('r')
  const card = page.getByTestId('encounter-card')
  while (!(await card.isVisible())) await page.keyboard.press('Enter')
  await gladeRests(page)
  await page.keyboard.press('1')
  await expect(page.getByTestId('approach-stage')).toBeFocused()
  const answered = reply(page, 'offer')
  await page.keyboard.press('Space')
  await hammerSpace(page)
  expect(((await (await answered).json()) as OfferResult).touches).not.toContain('perfect')
  await hearAnswer(page)
})

test('scattered bait calls somebody without a search', async ({ page }) => {
  const before = await drawsOf(page)
  const drawn = reply(page, 'draw')
  await page.getByTestId('lure-reed').click()
  expect((await drawn).ok()).toBe(true)
  await expect(page.getByTestId('encounter-card')).toBeVisible({ timeout: 20_000 })
  await gladeRests(page)
  expect(await drawsOf(page)).toBe(before)
})

test('a moon needs no rings, and a good hand wins somebody over in the end', async ({ page }) => {
  await catchWithMoonCharm(page)
  await expect(page.getByTestId('approach-stage')).toHaveCount(0)
  await gladeRests(page)
  await throwUntilCaught(page)
  await expect(page.getByTestId('throw-result')).toHaveAttribute('data-caught', 'true')
})

test('less motion means no show at all, but the rings stay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByTestId('draw-next').click()
  await expect(page.getByTestId('encounter-card')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('skip-search')).toHaveCount(0)
  await gladeRests(page)
  const guest = await layBait(page, 'reed')
  const answered = reply(page, 'offer')
  await playRings(page, guest.approach!.rings)
  expect(((await (await answered).json()) as OfferResult).touches).not.toContain('missed')
})

const SIZES = [[320, 568], [360, 560], [360, 640], [390, 844], [430, 780], [568, 320], [640, 360], [844, 390], [800, 800], [768, 1024], [1024, 600], [1280, 679], [1280, 860], [1366, 768], [1920, 1080], [2560, 1080]] as const

// Runs in the page
function outOfReach(wanted: string[]) {
  return wanted.filter((selector) => {
    const thing = document.querySelector(selector)
    const { left, top, width, height, right, bottom } = thing?.getBoundingClientRect() ?? new DOMRect()
    const inside = width > 0 && left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
    const above = document.elementFromPoint(left + width / 2, top + height / 2)
    return !inside || !(thing!.contains(above) || above?.contains(thing!))
  })
}
function overlaps(apart: string[][]) {
  const boxes = (selector: string) => [...document.querySelectorAll(selector)].map((thing) => thing.getBoundingClientRect()).filter(({ width }) => width > 1)
  const slack = 3
  const found = apart.filter(([one, other]) => boxes(one!).some((a) => boxes(other!).some((b) =>
    a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack))).map((pair) => pair.join(' over '))
  return document.documentElement.scrollWidth > innerWidth ? [...found, 'scrolls sideways'] : found
}

// A new layout may slide in once more
const settled = (page: Page) => page.evaluate(() => Promise.allSettled(document.getAnimations().filter(({ effect }) => effect?.getTiming().iterations !== Infinity).map(({ finished }) => finished)))

async function inspect(page: Page, wanted: string[], apart: string[][]) {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    await settled(page)
    expect.soft(await page.evaluate(outOfReach, wanted), `${width}x${height}`).toEqual([])
    expect.soft(await page.evaluate(overlaps, apart), `${width}x${height}`).toEqual([])
  }
}
const id = (name: string) => `[data-testid="${name}"]`

test('nothing covers the search, the baits or the way back on any screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Sets its own sizes')
  await inspect(page, [id('draw-next'), id('lure-reed'), id('lure-pearl'), id('open-odds'), id('notice'), '.topbar a'], [['.pity-note > *', '.topbar .btn'], [id('notice'), '.belt'], [id('notice'), '.pity-note > *']])
  await searchGlade(page)
  await inspect(page, ['.name-board h2', '.name-traits', id('bait-reed'), id('bait-moon'), id('draw-next'), id('scatter'), id('recipe'), id('open-odds'), '.topbar a'],
    [['.pity-note > *', '.name-board'], ['.pity-note > *', '.name-tier'], ['.pity-note > *', '.topbar .btn'], ['.name-place', '.belt'], ['.bait-count', '.bait strong'], ['.belt-main', '.belt-side']])
})

test('nothing covers the plate of whoever joined on any screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Sets its own sizes')
  await catchWithMoonCharm(page)
  await expect(page.locator('.belt[data-kind="joined"] [data-testid="draw-next"]')).toBeEnabled()
  await inspect(page, ['.plate-head h2', '.tier-stars', '.plate-news', id('watch-ultimate'), id('draw-next'), id('scatter'), '.topbar a'],
    [['.plate-head', '.topbar .btn'], ['.plate-page', '.topbar .btn'], ['.plate-page', '.belt-side'], ['.plate-stamp', '.plate-traits > *']])
})
