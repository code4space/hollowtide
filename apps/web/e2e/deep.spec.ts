import { expect, test, type Page } from '@playwright/test'
import { newName, PASSWORD, runInApi } from './accounts'
import { attack, attackWell, playToTheEnd } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
})
test.afterEach(() => expect(problems).toEqual([]))

// Somebody of that level, who has finished so many islands
async function arrive(page: Page, level: number, islands: number) {
  const username = newName()
  await runInApi('seed', username, PASSWORD, String(level), String(islands))
  const answer = await page.request.post('/api/auth/login', { data: { username, password: PASSWORD }, headers: { 'x-requested-with': 'game' } })
  expect(answer.ok()).toBe(true)
  await page.goto('/')
  await expect(page.getByTestId('screen-hub')).toBeVisible()
}
async function dive(page: Page, depth: number) {
  await page.getByTestId(`choose-${depth}`).click()
  await expect(page.getByTestId('screen-divers')).toBeVisible()
  await page.getByTestId('dive').or(page.getByTestId('dock-start')).first().click()
  await expect(page.getByTestId('boss-bar')).toBeVisible()
}

test('a Sleeper is found, settled at two depths and leaves its dream and its flag', async ({ page }) => {
  // A grown crew far above both, as this is not about winning
  await arrive(page, 110, 1)
  await page.goto('/deep')
  await expect(page.getByTestId('visit-axolullaby')).toHaveCount(0)
  await page.getByTestId('visit-harrowhull').click()
  await expect(page.getByTestId('screen-sleeper')).toBeVisible()
  await expect(page.getByTestId('choose-2')).toHaveCount(0)

  await dive(page, 1)
  // The same fight after a reload
  await page.reload()
  await expect(page.getByTestId('boss-bar')).toContainText('Harrowhull')
  await playToTheEnd(page, attackWell)
  // Its dream has the page to itself, before any number
  await expect(page.getByTestId('companion').getByRole('heading', { level: 1 })).toHaveText('Inkeeper joins you')
  await expect(page.getByTestId('result-deep')).toHaveCount(0)
  const onward = page.getByTestId('companion-next')
  await expect(onward).toBeInViewport()
  await expect(onward).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('dream-joined')).toBeVisible()
  // Back to its cave, and down again
  await page.getByTestId('result-deep').click()
  await page.getByTestId('visit-harrowhull').click()
  await dive(page, 2)
  await playToTheEnd(page, attackWell)
  await page.getByTestId('result-deep').click()

  await page.goto('/deep')
  // The first flag flies by itself
  const flag = page.getByTestId('fly-harrowhull')
  await expect(flag).toHaveAttribute('aria-pressed', 'true')
  await flag.click()
  await expect(flag).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await expect(flag).toHaveAttribute('aria-pressed', 'false')
})

test('a lost dive says what cost most and what would have helped', async ({ page }) => {
  await arrive(page, 4, 1)
  await page.goto('/deep/harrowhull')
  await dive(page, 1)
  await playToTheEnd(page, attack)
  await expect(page.getByTestId('companion')).toHaveCount(0)
  // Reason, levels and lesson need no scrolling
  for (const part of ['deep-advice', 'deep-levels', 'deep-learned']) await expect(page.getByTestId(part)).toBeInViewport()
  await expect(page.getByTestId('result-practice')).toBeVisible()
  await expect(page.getByTestId('result-rematch')).toBeVisible()
  await page.goto('/deep/harrowhull')
  await expect(page.getByTestId('notes').getByRole('listitem').first()).toBeVisible()
  await expect(page.getByTestId('choose-2')).toHaveCount(0)
})
