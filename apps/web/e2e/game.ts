import { expect, type Page } from '@playwright/test'
import { enroll, newName, PASSWORD } from './accounts'

export async function register(page: Page) {
  const username = newName()
  await page.goto('/')
  await page.getByTestId('auth-tab-register').click()
  await page.getByTestId('auth-username').fill(username)
  await page.getByTestId('auth-password').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()
  // Everybody begins on the beach
  await expect(page.getByTestId('screen-cove')).toBeVisible()
  return username
}

// Text on the starter's button, name first
const starters = new WeakMap<Page, string>()

// An old hand, who has the guide behind them
export async function joinWithStarter(page: Page) {
  const username = await enroll(page)
  await page.goto('/')
  await expect(page.getByTestId('screen-starter')).toBeVisible()
  const pick = page.getByTestId('starter-pick-combat')
  starters.set(page, await pick.innerText())
  await pick.click()
  await page.getByTestId('starter-confirm').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
  return username
}

export async function catchWithMoonCharm(page: Page) {
  await page.goto('/encounter')
  const name = page.getByTestId('encounter-card').getByRole('heading')
  // Another starter would only add a star
  for (let draws = 0; draws < 3; draws++) {
    const drawn = page.waitForResponse((response) => response.url().includes('/gacha/draw'))
    await page.getByTestId('draw-next').click()
    await drawn
    if (!starters.get(page)?.startsWith(await name.innerText())) break
  }
  await page.getByTestId('throw-moon').click()
  await expect(page.getByTestId('throw-result')).toContainText('CONGRATS')
}

const CHARMS = ['pearl', 'shell', 'reed', 'moon']

export async function throwUntilCaught(page: Page) {
  const joined = page.getByTestId('throw-result').filter({ hasText: 'CONGRATS' })
  // The belt leaves the page once it is caught
  const canThrow = (charm: string) => page.getByTestId(`throw-${charm}`).isEnabled({ timeout: 1000 }).catch(() => false)
  for (let throws = 0; throws < 20; throws++) {
    if (await joined.isVisible()) return
    for (const charm of CHARMS) {
      if (await canThrow(charm)) { await page.getByTestId(`throw-${charm}`).click(); break }
    }
    const skip = page.getByTestId('skip-throw')
    if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {})
    await expect(page.getByTestId('throw-result')).toBeVisible()
    if ((await page.getByTestId('throw-result').innerText()).includes('CONGRATS')) return
  }
  throw new Error('Never caught it')
}

export async function startBattle(page: Page, team = 1) {
  await page.goto('/prepare')
  for (let size = 2; size <= team; size++) {
    await page.getByTestId('pick-tile').and(page.locator('[aria-pressed="false"]')).first().click()
    await expect(page.getByRole('heading', { name: `Battle deck ${size}/3` })).toBeVisible()
  }
  await page.getByTestId('start-battle').click()
  await expect(page.getByTestId('screen-battle')).toBeVisible()
}

export async function attack(page: Page) {
  await page.getByTestId('command-attack').click()
  await page.locator('[data-testid^="command-target-b"]').first().click()
}

// Element ability first, as a person would
export async function attackWell(page: Page) {
  const ability = page.locator('[data-testid="command-element"]:not([aria-disabled])')
  if (!(await ability.isVisible())) return attack(page)
  await ability.click()
  const target = page.locator('[data-testid^="command-target-"]').first()
  await ((await target.isVisible()) ? target : ability).click()
}

// Attacks with 1 and Enter until somebody wins
export async function playWithKeys(page: Page) {
  const result = page.getByTestId('screen-result')
  const command = page.getByTestId('command-attack')
  await page.keyboard.press('r')
  await page.keyboard.press('r')
  await expect(page.getByTestId('speed-skip')).toHaveAttribute('aria-pressed', 'true')
  for (let turn = 0; turn < 120; turn++) {
    await expect(result.or(command)).toBeVisible()
    if (await result.isVisible()) return
    const answer = page.waitForResponse((response) => response.url().includes('/actions'))
    await page.keyboard.press('1')
    await page.keyboard.press('Enter')
    await answer
  }
  throw new Error('The battle did not end')
}

export async function playToTheEnd(page: Page, strike = attack) {
  await page.getByTestId('speed-skip').click()
  const result = page.getByTestId('screen-result')
  const command = page.getByTestId('command-attack')
  for (let turn = 0; turn < 120; turn++) {
    await expect(result.or(command)).toBeVisible()
    if (await result.isVisible()) return
    await strike(page)
  }
  throw new Error('The battle did not end')
}

// Losses teach, so a new team gets there
export async function winTheLanding(page: Page, inFirstFight = async () => {}) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.goto('/adventure')
    await page.getByTestId('set-out').click()
    await page.getByTestId('node-go').click()
    await expect(page.getByTestId('screen-battle')).toBeVisible()
    if (attempt === 0) await inFirstFight()
    await playToTheEnd(page, attackWell)
    const won = await page.getByRole('heading', { name: 'YOU WIN' }).isVisible()
    if (!won) await expect(page.getByText('The expedition ends here')).toBeVisible()
    await page.getByTestId('result-map').click()
    if (won) return
    await expect(page.getByTestId('set-out')).toBeVisible()
  }
  throw new Error('The landing was never won')
}
