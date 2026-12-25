import { expect, test, type Page } from '@playwright/test'
import { gladeRests, joinWithStarter, searchGlade } from './game'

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

test('hasty clicks pay for one search and show who really came', async ({ page }) => {
  const before = await drawsOf(page)
  const drawn = page.waitForResponse((response) => response.url().includes('/gacha/draw'))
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
  const drawn = page.waitForResponse((response) => response.url().includes('/gacha/draw'))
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

test('five come at once and the book remembers all of them', async ({ page }) => {
  const before = await drawsOf(page)
  await searchGlade(page, { party: true })
  expect(await drawsOf(page)).toBe(before - 5)
  await page.getByTestId('open-visitors').click()
  await expect(page.getByTestId('visitors').getByRole('listitem').first()).toBeVisible()
  await expect(page.getByTestId('visitors').locator('[data-fate="here"]')).toHaveCount(5)
})

test('less motion means no show at all', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByTestId('draw-next').click()
  await expect(page.getByTestId('encounter-card')).toBeVisible({ timeout: 3000 })
  await expect(page.getByTestId('skip-search')).toHaveCount(0)
})

// Runs in the page
function overlaps() {
  const boxes = (selector: string) => [...document.querySelectorAll(selector)].map((thing) => thing.getBoundingClientRect()).filter(({ width }) => width > 1)
  const apart = [['.pity-note > *', '.name-board'], ['.pity-note > *', '.name-tier'], ['.pity-note > *', '.topbar .btn'], ['.name-place', '.belt'], ['.charm-count', '.charm-pocket strong']]
  const slack = 3
  const found = apart.filter(([one, other]) => boxes(one!).some((a) => boxes(other!).some((b) =>
    a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack)))
  return document.documentElement.scrollWidth > innerWidth ? [...found, 'scrolls sideways'] : found
}

test('nothing covers the board, the charms or the way back on any screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Sets its own sizes')
  await searchGlade(page, { party: true })
  for (const [width, height] of [[320, 568], [360, 560], [360, 640], [390, 844], [430, 780], [568, 320], [640, 360], [844, 390], [800, 800], [768, 1024], [1024, 600], [1280, 679], [1280, 860], [1366, 768], [1920, 1080], [2560, 1080]] as const) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(250)
    const covered = await page.evaluate(() => {
      const wanted = ['.name-board h2', '.name-traits', '[data-testid="throw-reed"]', '[data-testid="throw-moon"]', '[data-testid="draw-next"]', '[data-testid="draw-party"]', '[data-testid="open-odds"]', '.topbar a']
      return wanted.filter((selector) => {
        const thing = document.querySelector(selector)
        const { left, top, width, height, right, bottom } = thing?.getBoundingClientRect() ?? new DOMRect()
        const inside = width > 0 && left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight
        const top_ = document.elementFromPoint(left + width / 2, top + height / 2)
        return !inside || !(thing!.contains(top_) || top_?.contains(thing!))
      })
    })
    expect.soft(covered, `${width}x${height}`).toEqual([])
    expect.soft(await page.evaluate(overlaps), `${width}x${height}`).toEqual([])
  }
})
