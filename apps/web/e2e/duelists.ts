import { expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'
import { joinWithStarter, throwUntilCaught } from './game'

export interface Duelist {
  page: Page
  name: string
  problems: string[]
}

async function gatherTeam(page: Page) {
  const unpicked = page.getByTestId('pick-tile').and(page.locator('[aria-pressed="false"]:enabled'))
  // A second catch of one species adds none
  for (let caught = 1; caught <= 8; caught++) {
    await page.goto('/encounter')
    await page.getByTestId('draw-next').click()
    await throwUntilCaught(page)
    if (caught < 2) continue
    await page.goto('/prepare')
    await expect(page.getByTestId('pick-tile').first()).toBeVisible()
    if ((await page.getByTestId('pick-tile').count()) < 3) continue
    await unpicked.first().click()
    await unpicked.first().click()
    await page.getByTestId('save-team').click()
    await expect(page.getByText('Team saved.')).toBeVisible()
    return
  }
  throw new Error('Never found three different driftkin')
}

export async function enterDuelist(browser: Browser, options: BrowserContextOptions): Promise<Duelist> {
  const page = await (await browser.newContext(options)).newPage()
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  const name = await joinWithStarter(page)
  await gatherTeam(page)
  return { page, name, problems }
}

export async function meetByCode(host: Duelist, guest: Duelist) {
  await Promise.all([host, guest].map(({ page }) => page.goto('/duel')))
  await host.page.getByTestId('make-code').click()
  const code = await host.page.getByTestId('duel-code').innerText()
  await guest.page.getByTestId('join-code').fill(code)
  await guest.page.getByTestId('join-duel').click()
  await inBattle(host, guest)
}

export async function inBattle(...duelists: Duelist[]) {
  for (const { page } of duelists) {
    await expect(page.getByTestId('screen-battle')).toBeVisible()
    await page.getByTestId('speed-skip').click()
  }
}

export async function whoseTurn(a: Duelist, b: Duelist): Promise<[active: Duelist, waiting: Duelist]> {
  const command = ({ page }: Duelist) => page.getByTestId('command-attack')
  await expect.poll(async () => (await command(a).isVisible()) !== (await command(b).isVisible()), { timeout: 15_000 }).toBe(true)
  return (await command(a).isVisible()) ? [a, b] : [b, a]
}

export async function strike({ page }: Duelist) {
  const answer = page.waitForResponse((response) => response.url().includes('/actions'))
  await page.getByTestId('command-attack').click()
  await page.locator('[data-testid^="command-target-"]').first().click()
  return (await answer).status()
}

export const healthOf = ({ page }: Duelist) => page.locator('.plate-numbers')
