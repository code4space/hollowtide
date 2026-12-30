import { expect, test } from '@playwright/test'
import { PASSWORD } from './accounts'
import { catchWithMoonCharm, joinWithStarter, playToTheEnd, playWithKeys, register, searchGlade, seeDeckOf, startBattle } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
})
test.afterEach(() => expect(problems).toEqual([]))

test('new player joins, catches, builds a team, fights and returns later', async ({ page }) => {
  const username = await joinWithStarter(page)
  await catchWithMoonCharm(page)

  await page.goto('/prepare')
  await seeDeckOf(page, 2)
  await page.getByTestId('start-battle').click()
  await expect(page.getByTestId('screen-battle')).toBeVisible()
  await playToTheEnd(page)
  await expect(page.getByRole('heading', { name: /YOU (WIN|LOSE)/ })).toBeVisible()
  const won = await page.getByRole('heading', { name: 'YOU WIN' }).isVisible()

  await page.getByTestId('result-home').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
  await page.goto('/journal')
  await page.getByTestId('change-title').click()
  await expect(page.getByTestId('title-sheet')).toContainText(won ? '1 win, 0 losses' : '0 wins, 1 loss')
  await page.goto('/')

  await page.getByTestId('nav-settings').click()
  await page.getByTestId('logout').click()
  await expect(page.getByTestId('screen-auth')).toBeVisible()
  await page.getByTestId('auth-username').fill(username)
  await page.getByTestId('auth-password').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('hub-collection')).toContainText('2 caught')
})

test('shows the same odds the server uses', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/encounter')
  await searchGlade(page)
  await expect(page.getByTestId('bait-moon')).toContainText('100%')
  const odds = await (await page.request.get('/api/gacha/odds')).json()
  await page.getByTestId('open-odds').click()
  const book = page.getByTestId('odds-sheet').locator('table')
  for (const { tier, chance } of odds.places[0].encounter) {
    await expect(book.locator('tbody tr').nth(tier - 1).locator('td').first()).toHaveText(`${chance}%`)
  }
  await page.getByRole('tab', { name: 'Who stays' }).click()
  for (const { tier, chances } of odds.catch) {
    // The first cell counts the tries
    const told = Object.values(chances as Record<string, { least: number; best: number }>).map(({ least, best }) => (least === best ? `${best}%` : `${least}% to ${best}%`))
    await expect(book.locator('tbody tr').nth(tier - 1).locator('td:nth-of-type(n + 2)')).toHaveText(told)
  }
})

test('a reload mid-battle resumes the same battle', async ({ page }) => {
  await joinWithStarter(page)
  // A lone starter can fall at once
  await catchWithMoonCharm(page)
  await startBattle(page, 2)
  await page.getByTestId('speed-skip').click()
  const action = page.waitForResponse((response) => response.url().includes('/actions'))
  await page.getByTestId('command-defend').click()
  await action
  await expect(page.getByTestId('command-attack')).toBeVisible()
  const health = page.locator('.plate-numbers')
  const before = await health.allTextContents()
  await page.reload()
  await expect(page.getByTestId('screen-battle')).toBeVisible()
  await expect(health).toHaveText(before)
  await page.goto('/')
  await expect(page.getByTestId('resume-battle')).toBeVisible()
})

test('a High Stakes forfeit exiles the wagered creature', async ({ page }) => {
  await joinWithStarter(page)
  await catchWithMoonCharm(page)
  await page.goto('/prepare')
  await seeDeckOf(page, 2)
  await page.getByTestId('mode-highStakes').check()
  await expect(page.getByTestId('start-battle')).toBeDisabled()
  await page.locator('[data-testid^="wager-"]').last().check()
  await page.getByTestId('start-battle').click()
  await expect(page.getByTestId('wager-confirm')).toBeDisabled()
  await page.getByTestId('wager-accept').check()
  await page.getByTestId('wager-confirm').click()
  const refused = page.getByText(/Wager a creature with at least/)
  await expect(page.getByTestId('screen-battle').or(refused)).toBeVisible()
  if (await refused.isVisible()) {
    await page.locator('[data-testid^="wager-"]').first().check()
    await page.getByTestId('start-battle').click()
    await page.getByTestId('wager-accept').check()
    await page.getByTestId('wager-confirm').click()
  }
  await page.getByTestId('speed-skip').click()
  await page.getByTestId('forfeit').click()
  await page.getByTestId('forfeit-confirm').click()
  await expect(page.getByTestId('exile-notice')).toBeVisible()
  await page.getByTestId('result-home').click()
  await expect(page.getByTestId('hub-collection')).toContainText('1 caught')
})

test('a whole battle works from the keyboard alone', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/prepare')
  const start = page.getByTestId('start-battle')
  await expect(start).toBeEnabled()
  await page.keyboard.press('Enter')
  await expect(start).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('screen-battle')).toBeVisible()
  await expect(page.getByTestId('command-attack')).toBeVisible()

  await page.keyboard.press('1')
  await expect(page.getByTestId('command-back')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('command-back')).toBeHidden()
  await page.keyboard.press('p')
  await expect(page.getByTestId('battle-menu-sheet')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('battle-menu-sheet')).toBeHidden()

  await playWithKeys(page)
  const onward = page.getByTestId('screen-result').locator('[data-focus-first]')
  await expect(onward).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('screen-result')).toBeHidden()
})

test('a whole battle works with the mouse alone', async ({ page }) => {
  await joinWithStarter(page)
  await startBattle(page)
  await page.getByTestId('speed-skip').click()
  await page.getByTestId('command-attack').click()
  await page.getByTestId('command-back').click()
  await expect(page.getByTestId('command-back')).toBeHidden()
  await playToTheEnd(page)
  await page.getByTestId('result-home').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
})

test('opens a place of the team for a swap from the keyboard', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/prepare')
  await expect(page.getByRole('heading', { name: 'Battle deck 1/3' })).toBeVisible()
  await expect(page.getByTestId('pick-tile').first()).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.getByText(/Who takes the place of/)).toBeVisible()
  await expect(page.getByTestId('pick-tile').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByText(/Who takes the place of/)).toBeHidden()
  // A phone keeps the team in a dock while the roster is on screen
  await expect(page.locator('[data-berth]:focus')).toHaveAttribute('aria-label', /, place 1/)
  await expect(page.getByTestId('screen-prepare')).toBeVisible()
})

test('settings survive a reload and no token is stored', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/settings')
  await page.getByTestId('setting-reducedMotion').check()
  await page.reload()
  await expect(page.getByTestId('setting-reducedMotion')).toBeChecked()
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))
  expect(stored).not.toMatch(/eyJ|token/i)
})

test('stays playable when every outside host is down', async ({ page }) => {
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort())
  await joinWithStarter(page)
  await catchWithMoonCharm(page)
  await startBattle(page, 2)
  await playToTheEnd(page)
})

test('explains an unreachable server and recovers', async ({ page }) => {
  await joinWithStarter(page)
  const server = (url: URL) => url.pathname.startsWith('/api/')
  await page.route(server, (route) => route.abort())
  await page.reload()
  await expect(page.getByTestId('error-state')).toBeVisible()
  await page.unroute(server)
  await page.getByTestId('retry').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
})

test('shows a wrong password next to the form', async ({ page }) => {
  await register(page)
  await page.context().clearCookies()
  await page.goto('/')
  await page.getByTestId('auth-username').fill('nobody_here')
  await page.getByTestId('auth-password').fill('wrong-password')
  await page.getByTestId('auth-submit').click()
  await expect(page.getByText('Wrong name or password')).toBeVisible()
})
