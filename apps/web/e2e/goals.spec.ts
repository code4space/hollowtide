import { expect, test } from '@playwright/test'
import { joinWithStarter, playToTheEnd, searchGlade, throwUntilCaught } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
})
test.afterEach(() => expect(problems).toEqual([]))

test('befriending fills the almanac, and the journal pays once', async ({ page }) => {
  test.slow()
  await joinWithStarter(page)
  await page.goto('/encounter')
  // One of them may be the kind of the starter
  const kinds = new Set<string>()
  while (kinds.size < 5) {
    await searchGlade(page)
    kinds.add(await throwUntilCaught(page))
  }

  await page.goto('/almanac')
  await expect(page.getByTestId('almanac-count')).toContainText(/^[1-9]\d* of 116 befriended/)

  await page.goto('/journal')
  await page.getByTestId('tab-achievement').click()
  await page.getByTestId('claim-ladder-kin-1').click()
  await expect(page.getByTestId('claim-result')).toBeVisible()
  await page.getByTestId('claim-close').click()
  await expect(page.getByTestId('claim-ladder-kin-1')).toHaveCount(0)
  await page.reload()
  await page.getByTestId('tab-achievement').click()
  await expect(page.getByTestId('goal-ladder-kin-2')).toBeVisible()
  await expect(page.getByTestId('claim-ladder-kin-1')).toHaveCount(0)
})

test('the almanac is read by keyboard, page by page', async ({ page }) => {
  await joinWithStarter(page)
  await page.getByTestId('hub-almanac').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('almanac-count')).toContainText('1 of 116 befriended')

  await page.getByTestId('almanac-contents').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('almanac-index')).toBeFocused()
  await page.getByTestId('almanac-state-befriended').click({ force: true })
  await expect(page.getByTestId('almanac-found')).toHaveText('1 entry')
  await page.getByTestId('almanac-entry').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('almanac-abilities')).toBeVisible()
  const name = await page.getByTestId('almanac-name').innerText()

  await page.keyboard.press('e')
  await expect(page.getByTestId('almanac-name')).not.toHaveText(name)
  await page.keyboard.press('q')
  await expect(page.getByTestId('almanac-name')).toHaveText(name)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/state=befriended/)
  await expect(page.getByTestId('almanac-found')).toHaveText('1 entry')
})

test('a climb is fought, remembered and shown on the board', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/')
  await page.getByTestId('hub-tower').click()
  await page.getByTestId('start-climb').click()
  await page.getByTestId('climb').click()
  await expect(page.getByTestId('screen-battle')).toBeVisible()
  await playToTheEnd(page)
  const won = await page.getByRole('heading', { name: 'YOU WIN' }).isVisible()

  await page.goto('/tower')
  if (won) {
    await expect(page.getByTestId('climb')).toBeDisabled()
    await page.locator('[data-testid^="boon-"]').first().click()
    await expect(page.getByTestId('climb')).toBeEnabled()
    await expect(page.getByTestId('best')).toContainText('1')
  } else {
    await expect(page.getByTestId('start-climb')).toBeVisible()
    await expect(page.getByTestId('best')).toContainText('0')
  }
  await page.getByTestId('open-leaderboard').click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('the journal and the Spire work without a mouse', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/journal?tab=story')
  await expect(page.getByTestId('tab-story')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('e')
  await expect(page.getByTestId('tab-side')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('q')
  await expect(page.getByTestId('tab-story')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('t')
  await expect(page.getByTestId('title-sheet')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('title-sheet')).toBeHidden()

  await page.goto('/tower')
  await expect(page.getByTestId('start-climb')).toBeEnabled()
  await page.keyboard.press('l')
  await expect(page.getByTestId('leaderboard')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('leaderboard')).toBeHidden()
  await page.keyboard.press('g')
  await expect(page.getByTestId('climb')).toBeEnabled()
  await page.keyboard.press('g')
  await expect(page.getByTestId('screen-battle')).toBeVisible()
})
