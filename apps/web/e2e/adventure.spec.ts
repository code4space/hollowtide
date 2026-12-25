import { expect, test, type Page } from '@playwright/test'
import { catchWithMoonCharm, joinWithStarter, playToTheEnd } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
})
test.afterEach(() => expect(problems).toEqual([]))

async function joinWithTeam(page: Page) {
  await joinWithStarter(page)
  await catchWithMoonCharm(page)
  await page.goto('/prepare')
  await page.getByTestId('pick-tile').and(page.locator('[aria-pressed="false"]')).first().click()
  await page.getByTestId('save-team').click()
  await expect(page.getByText('Team saved.')).toBeVisible()
}

// Losses teach, so a new team gets there
async function winTheLanding(page: Page) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.goto('/adventure')
    await page.getByTestId('set-out').click()
    await page.getByTestId('node-go').click()
    await expect(page.getByTestId('screen-battle')).toBeVisible()
    await playToTheEnd(page)
    const won = await page.getByRole('heading', { name: 'YOU WIN' }).isVisible()
    if (!won) await expect(page.getByText('The expedition ends here')).toBeVisible()
    await page.getByTestId('result-map').click()
    if (won) return
    await expect(page.getByTestId('set-out')).toBeVisible()
  }
  throw new Error('The landing was never won')
}

test('a new team lands, explores the wreck, finds the secret and rests', async ({ page }) => {
  await joinWithTeam(page)
  await page.goto('/')
  await page.getByTestId('hub-adventure').click()
  await expect(page.getByTestId('screen-adventure')).toBeVisible()
  await expect(page.getByTestId('node-stair')).toHaveCount(0)
  await winTheLanding(page)
  await expect(page.getByTestId('node-landing')).toHaveAttribute('data-cleared', 'true')

  await page.getByTestId('node-hut').click()
  await expect(page.getByText('You cannot reach this place from here')).toBeVisible()
  await expect(page.getByTestId('node-go')).toHaveCount(0)

  await page.getByTestId('node-wreck').click()
  await page.getByTestId('node-go').click()
  await expect(page.getByTestId('choice-hold').locator('..')).toContainText('60%')
  await page.getByTestId('choice-log').click()
  await expect(page.getByTestId('node-result')).toContainText('stair')
  await expect(page.getByTestId('node-stair')).toBeVisible()

  await page.getByTestId('node-hut').click()
  await page.getByTestId('node-go').click()
  await expect(page.getByTestId('node-result')).toContainText('rested')
  await expect(page.getByTestId('travel-member').first()).toContainText('100% HP')

  await page.reload()
  await expect(page.getByTestId('node-hut')).toHaveAttribute('data-state', 'here')
  await page.getByTestId('leave').click()
  await page.getByTestId('leave-confirm').click()
  await expect(page.getByTestId('start-hut')).toBeChecked()
  await page.getByTestId('set-out').click()
  await expect(page.getByTestId('node-crossing')).toHaveAttribute('data-state', 'open')
})

test('an expedition battle survives a reload and is offered on the map', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/adventure')
  await page.getByTestId('set-out').click()
  await page.getByTestId('node-go').click()
  await expect(page.getByTestId('screen-battle')).toContainText('Adventure')
  await page.goto('/adventure')
  await expect(page.getByTestId('leave')).toBeDisabled()
  await page.getByTestId('resume-battle').click()
  await expect(page.getByTestId('command-attack')).toBeVisible()
  await page.getByTestId('forfeit').click()
  await expect(page.getByText('Your expedition ends too')).toBeVisible()
})

test('the sea chart names the islands and says how to reach the next one', async ({ page }) => {
  await joinWithStarter(page)
  await page.goto('/adventure')
  await page.getByTestId('open-chart').click()
  await expect(page.getByTestId('island-drybell')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('2')
  await expect(page.getByTestId('locked-by')).toContainText('Finish Drybell Cay')
  await expect(page.getByTestId('go-ashore')).toHaveCount(0)
  await page.keyboard.press('1')
  await page.keyboard.press('g')
  await expect(page.getByTestId('set-out')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('island-note')).toBeVisible()
})
