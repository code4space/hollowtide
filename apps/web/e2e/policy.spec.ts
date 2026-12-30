import { expect, test } from '@playwright/test'
import { joinWithStarter, register } from './game'
import { watchPolicy } from './policy'

const PAGES = ['/', '/cove', '/collection', '/almanac', '/adventure', '/encounter', '/practice', '/tower', '/duel', '/journal', '/settings', '/mill', '/deep', '/admin']

test('every page keeps to the rules the live site sets', async ({ page }) => {
  const kept = watchPolicy(page)
  const answer = await page.goto('/')
  expect(answer!.headers()['content-security-policy']).toContain("default-src 'none'")
  await joinWithStarter(page)
  for (const path of PAGES) {
    await page.goto(path)
    await expect(page.locator('[data-testid^="screen-"], .adm-door, main').first()).toBeVisible()
    // Sounds are made in a worker, once somebody touches the page
    await page.mouse.click(5, 5)
    await page.waitForTimeout(400)
  }
  await page.goto('/')
  await page.goto('/prepare')
  await page.getByTestId('start-battle').click()
  await expect(page.getByTestId('command-attack')).toBeVisible({ timeout: 30_000 })
  await page.getByTestId('command-attack').click()
  await page.waitForTimeout(3000)
  kept()
})

test('a new player keeps to them as well', async ({ page }) => {
  const kept = watchPolicy(page)
  await register(page)
  await page.mouse.click(100, 100)
  await page.waitForTimeout(1500)
  kept()
})
