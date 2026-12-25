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

// The page listens again once nothing moves any more
export const gladeRests = (page: Page) => expect(page.locator('.glade-foot[data-ready="true"][data-away="false"]')).toBeVisible({ timeout: 20_000 })

export async function searchGlade(page: Page, { party = false, skip = true } = {}) {
  await gladeRests(page)
  const drawn = page.waitForResponse((response) => response.url().includes('/gacha/draw'))
  await page.getByTestId(party ? 'draw-party' : 'draw-next').click()
  const leave = page.getByTestId('let-go')
  if (await leave.isVisible()) await leave.click()
  await drawn
  const card = page.getByTestId('encounter-card')
  // Somebody rare takes two taps
  while (skip && !(await card.isVisible())) await page.getByTestId('skip-search').click({ timeout: 1000 }).catch(() => undefined)
  await expect(card).toBeVisible({ timeout: 20_000 })
  await gladeRests(page)
}

export async function catchWithMoonCharm(page: Page) {
  await page.goto('/encounter')
  const name = page.getByTestId('encounter-card').getByRole('heading')
  // Another starter would only add a star
  for (let draws = 0; draws < 3; draws++) {
    await searchGlade(page)
    if (!starters.get(page)?.startsWith(await name.innerText())) break
  }
  await page.getByTestId('throw-moon').click()
  await expect(page.getByTestId('throw-result')).toHaveAttribute('data-caught', 'true')
}

const CHARMS = ['pearl', 'shell', 'reed', 'moon']

export async function throwUntilCaught(page: Page) {
  // The belt leaves the page once it is caught
  const canThrow = (charm: string) => page.getByTestId(`throw-${charm}`).isEnabled({ timeout: 1000 }).catch(() => false)
  for (let throws = 0; throws < 20; throws++) {
    await gladeRests(page)
    const answered = page.waitForResponse((response) => response.url().includes('/gacha/throw'))
    for (const charm of CHARMS) {
      if (await canThrow(charm)) { await page.getByTestId(`throw-${charm}`).click(); break }
    }
    const { caught } = await (await answered).json()
    await expect(page.getByTestId('throw-result').and(page.locator(`[data-caught="${caught}"]`))).toBeVisible()
    if (caught) return
  }
  throw new Error('Never caught it')
}

// A new friend takes a free place by itself
export const seeDeckOf = (page: Page, size: number) => expect(page.getByRole('heading', { name: `Battle deck ${size}/3` })).toBeVisible()

export async function startBattle(page: Page, team = 1) {
  await page.goto('/prepare')
  await seeDeckOf(page, team)
  await page.getByTestId('start-battle').click()
  await expect(page.getByTestId('screen-battle')).toBeVisible()
}

export async function attack(page: Page) {
  await page.getByTestId('command-attack').click()
  await page.locator('[data-testid^="command-target-b"]').first().click()
}

// Brings along whoever has room in the deck
export async function fillDeck(page: Page) {
  await expect(page.getByTestId('start-battle')).toBeVisible()
  const tiles = page.getByTestId('pick-tile')
  await expect(tiles.first()).toBeVisible()
  const [picked, free] = ['true', 'false'].map((pressed) => tiles.and(page.locator(`[aria-pressed="${pressed}"]`)))
  while (await picked!.count() < Math.min(3, await tiles.count())) {
    const before = await picked!.count()
    await free!.first().click()
    await expect(picked!).toHaveCount(before + 1)
  }
}

const STRONGEST_FIRST = ['finisher', 'signature', 'element']

// Strong moves first, as a person would
export async function attackWell(page: Page) {
  const ready = STRONGEST_FIRST.map((move) => page.locator(`[data-testid="command-${move}"]:not([aria-disabled])`))
  const open = await Promise.all(ready.map((move) => move.isVisible()))
  const ability = ready[open.indexOf(true)]
  if (!ability) return attack(page)
  await ability.click()
  // A mouse fires at once when there is nobody to choose, a finger is asked again
  const next = page.locator('[data-testid^="command-target-"], .move-card[data-armed="true"]').first()
  if (await next.isVisible()) await next.click()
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
