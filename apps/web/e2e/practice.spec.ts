import { expect, test, type Page } from '@playwright/test'
import { enroll } from './accounts'
import { joinWithStarter } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('response', (response) => { if (response.status() === 403) problems.push(`403 ${response.url()}`) })
})
test.afterEach(() => expect(problems).toEqual([]))

const coach = (page: Page) => page.getByTestId('coach')
const end = (page: Page) => page.getByTestId('lesson-end')
const countOf = (page: Page) => expect(page.getByTestId('practice-count'))

async function expectToFit(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect.soft(overflow, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(0)
}

const buttonInTheRing = (page: Page) => page.evaluate(() => {
  const ring = document.querySelector('.coach-ring')?.getBoundingClientRect()
  const under = ring ? document.elementsFromPoint(ring.x + ring.width / 2, ring.y + ring.height / 2) : []
  return under.map((one) => one.closest<HTMLElement>('button[data-testid]')).find((one) => one && !one.closest('.coach-mark'))?.dataset.testid ?? null
})

// Wrong moves are allowed, so every card stays within reach
const coveredCards = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.deck [data-card]')].filter((card) => {
  const { x, y, width, height } = card.getBoundingClientRect()
  return document.elementFromPoint(x + width / 2, y + height / 2)?.closest('.coach-mark')
}).map((card) => card.dataset.card))

// Does what the coach points at, and hits something when nobody speaks
async function followTheCoach(page: Page) {
  await page.getByTestId('speed-skip').click()
  const command = page.getByTestId('command-attack')
  const next = page.getByTestId('coach-next')
  const target = page.locator('[data-testid^="command-target-"]').first()
  for (let turn = 0; turn < 120; turn++) {
    await expect(end(page).or(next).or(command).first()).toBeVisible()
    if (await end(page).isVisible()) return
    if (await next.isVisible()) {
      await next.click()
      continue
    }
    await expect.poll(() => coveredCards(page)).toEqual([])
    const wanted = await buttonInTheRing(page)
    const answered = page.waitForResponse((response) => response.url().includes('/actions'))
    await (wanted ? page.getByTestId(wanted) : command).click()
    if (await target.isVisible()) await target.click()
    await answered
  }
  throw new Error('The lesson did not end')
}

test('a first lesson, played to the end and paid once', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice')
  await expect(page.getByTestId('screen-practice')).toBeVisible()
  await countOf(page).toHaveText('0 of 7 learned')
  await expectToFit(page)

  await page.getByTestId('practice-start-turns').click()
  await expect(coach(page)).toContainText('nobody gets hurt')
  await expectToFit(page)
  // A reload finds the same fight, and the same teacher
  await page.getByTestId('coach-next').click()
  await expect(coach(page)).toContainText('Choose Attack')
  await page.reload()
  await expect(coach(page)).toBeVisible()
  await followTheCoach(page)

  await expect(end(page)).toHaveAttribute('data-won', 'true')
  await expect(end(page)).toContainText('the first time only')
  await expectToFit(page)
  await page.getByTestId('lesson-board').click()
  await countOf(page).toHaveText('1 of 7 learned')
  await expect(page.getByTestId('practice-turns')).toHaveAttribute('data-state', 'done')
})

test('the coach can be sent away, and the fight goes on', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice')
  await page.getByTestId('practice-start-elements').click()
  await expect(coach(page)).toBeVisible()
  await page.getByTestId('coach-enough').click()
  await expect(coach(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('command-attack')).toBeVisible()
  await expect(coach(page)).toHaveCount(0)
})

test('the wheel of elements, and five questions about it', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice')
  await page.getByTestId('open-wheel').click()
  await page.getByTestId('wheel-frost').click()
  await expect(page.getByTestId('wheel-said')).toHaveText('Frost beats Tide and Stone. It fears Ember and Lumen.')
  for (const effect of ['weak', 'normal', 'resist']) await page.getByTestId(`match-${effect}`).click()
  await expect(page.getByText('27 instead of 40')).toBeVisible()
  await expectToFit(page)

  await page.getByTestId('school-tab-quiz').click()
  for (let at = 0; at < 5; at++) {
    await page.locator('.quiz-option').first().click()
    await page.getByTestId('quiz-next').click()
  }
  await expect(page.getByTestId('quiz-end')).toContainText('of 5')
  await expectToFit(page)
})

test('somebody grows up, and nothing is spent', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice')
  await page.getByTestId('practice-start-evolution').click()
  await expect(page.getByText('Rehearsal. Nothing is spent.')).toBeVisible()
  await page.getByTestId('deed-level').click()
  for (const chapter of [0, 1]) {
    // Every deed leaves once all of them are done
    await expect(async () => {
      const open = page.locator('[data-testid^="deed-"]:not([aria-disabled="true"])').first()
      if (await open.isVisible()) await open.click({ timeout: 500 })
      await expect(page.locator('[data-testid^="deed-"]')).toHaveCount(0, { timeout: 50 })
    }).toPass({ timeout: 20_000, intervals: [50] })
    await expectToFit(page)
    await page.locator('[data-testid^="open-2"]').last().click()
    await page.getByTestId('evolve-confirm').click()
    await expect(page.getByTestId('grown')).toBeVisible()
    if (chapter === 0) await expect(page.getByTestId('grown-next')).toHaveText('Let some time pass')
    await page.getByTestId('grown-next').click()
  }
  await expect(end(page)).toContainText('the first time only')
})

test('the approach, by hand and by keyboard', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice')
  await page.getByTestId('practice-start-catching').click()
  await page.getByTestId('bait-shell').click()
  const pad = page.getByTestId('approach-stage')
  await pad.focus()
  // Any touch counts for something, even a poor one
  await expect(async () => {
    if (await pad.isVisible()) await page.keyboard.press('Space')
    await expect(page.getByTestId('reckoning')).toBeVisible({ timeout: 100 })
  }).toPass({ timeout: 20_000, intervals: [400] })
  await expectToFit(page)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')

  for (const isLast of [false, true]) {
    await page.getByTestId('bait-pearl').click()
    await page.getByTestId('approach-steady').click()
    await page.getByTestId('catching-ask').click()
    if (isLast) await expect(page.getByRole('heading', { name: 'Mopewing stays' })).toBeVisible()
    await page.getByTestId('catching-next').click()
  }
  await expect(end(page)).toBeVisible()
})

test.describe('with motion turned down', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('a lesson works just the same', async ({ page }) => {
    await joinWithStarter(page)
    await page.goto('/practice/elements')
    await page.getByTestId('match-weak').click()
    await expect(page.getByText('60 instead of 40')).toBeVisible()
    await page.getByTestId('nav-back').click()
    await expect(page.getByTestId('swell')).toHaveCount(0)
    await page.getByTestId('practice-start-turns').click()
    await followTheCoach(page)
    await expect(end(page)).toBeVisible()
  })
})

test('the lessons that are not open yet say what comes first', async ({ page }) => {
  await enroll(page, 'landing')
  await page.goto('/practice')
  await expect(page.getByTestId('practice-turns')).toHaveAttribute('data-state', 'open')
  await expect(page.getByTestId('practice-captain')).toHaveAttribute('data-state', 'locked')
  await expect(page.getByTestId('practice-captain')).toContainText('win the first fight')
  await page.goto('/practice/evolution')
  await expect(page.getByTestId('screen-locked')).toBeVisible()
})
