import { expect, test, type Page } from '@playwright/test'
import { enroll } from './accounts'
import { expectOpen, hearOut, lessonEnd as end, playDrill } from './drill'
import { hammerSpace, joinWithStarter } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('response', (response) => { if (response.status() === 403) problems.push(`403 ${response.url()}`) })
})
test.afterEach(() => expect(problems).toEqual([]))

const countOf = (page: Page) => expect(page.getByTestId('practice-count'))

async function expectToFit(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect.soft(overflow, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(0)
}

test('a first drill, played to the end and paid once', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice')
  await expect(page.getByTestId('screen-practice')).toBeVisible()
  await countOf(page).toHaveText('0 of 8 learned')
  await expectToFit(page)

  await page.getByTestId('practice-start-turns').click()
  await expect(page.getByTestId('drill-card')).toBeVisible()
  await expectToFit(page)
  await hearOut(page)
  await expect(page.getByTestId('drill-step')).toContainText('Step 1 of')
  // A reload finds the same step
  await page.reload()
  await hearOut(page)
  await expect(page.getByTestId('drill-step')).toContainText('Step 1 of')
  await expectToFit(page)
  await playDrill(page)

  await expect(end(page)).toHaveAttribute('data-won', 'true')
  await expect(end(page)).toContainText('the first time only')
  await expectToFit(page)
  await page.getByTestId('lesson-board').click()
  await countOf(page).toHaveText('1 of 8 learned')
  await expect(page.getByTestId('practice-turns')).toHaveAttribute('data-state', 'done')
})

test('a wrong move is explained beside everything it names, the right one is praised', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice/turns')
  await hearOut(page)
  const [step, task, refusal] = ['drill-step', 'drill-task', 'drill-refusal'].map((id) => page.getByTestId(id))
  await expect(task!).toContainText('Attack')

  const [attack, guard] = [page.getByTestId('command-attack'), page.getByTestId('command-defend')]
  await expect(guard).toHaveAttribute('aria-disabled', 'true')
  await guard.click({ force: true })
  await expect(refusal!).toBeVisible()
  await expectOpen(page)
  // The frame is round what was pressed
  await expect.poll(async () => {
    const [mark, pressed] = await Promise.all([page.locator('.drill-no'), guard].map((one) => one.boundingBox()))
    return Math.max(Math.abs(mark!.x - pressed!.x), Math.abs(mark!.y - pressed!.y))
  }).toBeLessThan(12)
  await expect(step!).toContainText('Step 1 of')

  await attack.click()
  await page.locator('[data-unit-button="b1"]').click()
  await expect(refusal!).toContainText('third on the rope')
  await expect(step!).toContainText('Step 1 of')

  await page.locator('[data-unit-button="b0"]').click()
  await expect(page.getByTestId('drill-praise')).toBeVisible()
  await expect(task!).toHaveText('Right. Watch what it does.')
  await expect(page.getByTestId('drill-text')).toContainText('damage', { timeout: 20_000 })
  await expect(step!).toContainText('Step 2 of')
  // The next step is about these marks, so no tag tells the answer
  await hearOut(page)
  await attack.click()
  await page.locator('[data-unit-button="b1"]').click()
  await expect(refusal!).toContainText('Look for Tide')
  await expectOpen(page)
  for (const foe of ['b0', 'b1']) await expect(page.locator(`[data-testid="unit-${foe}"] .plate-weak`)).toBeVisible()
  await expect(page.locator('.outlook')).toHaveCount(0)
})

test('aiming says what the hit does and what else comes with it, and Guard what it leaves', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/practice/turns')
  await hearOut(page)
  await page.getByTestId('speed-skip').click()
  const line = page.locator('.deck-detail')
  const strike = async () => {
    await page.getByTestId('command-attack').click()
    await page.locator('[data-unit-button="b0"]').hover()
    await expect(line).toContainText('Cinderkid')
    await page.locator('[data-unit-button="b0"]').click()
    await hearOut(page)
  }
  await strike()
  await strike()

  const tag = page.locator('[data-testid="unit-a0"] .aimed-by')
  const before = Number((await tag.innerText()).replace(/\D/g, ''))
  await page.getByTestId('command-defend').focus()
  await expect(tag).toHaveAttribute('data-sheltered', 'true')
  expect(Number((await tag.innerText()).replace(/\D/g, ''))).toBeLessThan(before)
  await expect(line).toContainText(`instead of ${before}`)
  // All of it is on the screen
  expect(await line.evaluate((box) => box.scrollHeight - box.clientHeight)).toBeLessThanOrEqual(1)
})

test('a drill needs no mouse', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A phone has no keys')
  await joinWithStarter(page)
  await page.goto('/practice/turns')
  const next = page.getByTestId('drill-next')
  for (let turned = 0; turned < 2; turned++) {
    await expect(next).toBeFocused()
    await page.waitForTimeout(300)
    await page.keyboard.press('Enter')
  }
  // The hand lands on what is asked for
  await expect(page.getByTestId('command-attack')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('drill-refusal').or(page.getByTestId('drill-praise')).first()).toBeVisible()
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
  await page.getByTestId('approach-stage').focus()
  await page.keyboard.press('Space')
  await hammerSpace(page)
  await expect(page.getByTestId('reckoning')).toBeVisible({ timeout: 20_000 })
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
    await playDrill(page)
    await expect(end(page)).toBeVisible()
  })
})

test('the lessons that are not open yet say what comes first', async ({ page }) => {
  await enroll(page, 'landing')
  await page.goto('/practice')
  // The guide came through this one, and nobody was at the other
  await expect(page.getByTestId('practice-turns')).toHaveAttribute('data-state', 'done')
  await expect(page.getByTestId('practice-elements')).toHaveAttribute('data-state', 'open')
  await expect(page.getByTestId('practice-captain')).toHaveAttribute('data-state', 'locked')
  await expect(page.getByTestId('practice-captain')).toContainText('befriend another driftkin')
  // An address typed too early asks for nothing
  await page.goto('/practice/weather')
  await expect(page.getByTestId('practice-weather')).toHaveAttribute('data-state', 'locked')
  await page.goto('/practice/evolution')
  await expect(page.getByTestId('screen-locked')).toBeVisible()
})
