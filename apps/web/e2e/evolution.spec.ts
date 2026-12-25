import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { expect, test, type Page } from '@playwright/test'
import { PASSWORD } from './game'

const API = resolve(process.env.API_DIR ?? '../api')
const TSX = 'node_modules/tsx/dist/cli.mjs'
const LEVEL = '60'

// A player with everybody, strong enough that some can change today
async function seedPlayer() {
  const username = `evo${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`
  await promisify(execFile)(process.execPath, [TSX, 'scripts/seed.ts', username, PASSWORD, LEVEL], { cwd: API, env: process.env })
  return username
}

async function signIn(page: Page, username: string) {
  await page.goto('/login')
  await page.getByTestId('auth-username').fill(username)
  await page.getByTestId('auth-password').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
}

// Walks with Tab until a control has the focus, then presses it
async function pressByKey(page: Page, id: RegExp) {
  await expect(page.getByTestId(id).first()).toBeVisible()
  const isThere = () => page.evaluate((source) => new RegExp(source).test((document.activeElement as HTMLElement | null)?.dataset.testid ?? ''), id.source)
  for (let step = 0; step < 60 && !(await isThere()); step++) await page.keyboard.press('Tab')
  expect(await isThere()).toBe(true)
  await page.keyboard.press('Enter')
}

test.skip(!existsSync(resolve(API, TSX)), 'needs the API folder to seed a player')
// Never seed another server's database
test.skip(Boolean(process.env.API_URL) && !process.env.LOCAL_DB_PORT, 'API_URL needs its LOCAL_DB_PORT')

test('evolves a driftkin by keyboard and keeps the new form', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  await signIn(page, await seedPlayer())

  await page.goto('/collection?ready=1')
  const first = page.getByTestId('creature-tile').first()
  await expect(first).toHaveAttribute('aria-label', /ready to evolve/)
  await pressByKey(page, /^creature-tile$/)
  await expect(page.getByTestId('screen-creature')).toBeVisible()
  const before = await page.locator('h1').textContent()

  await pressByKey(page, /^open-evolution$/)
  await pressByKey(page, /^evolve-\d+$/)
  await expect(page.getByTestId('evolve-choice')).toContainText('cannot be undone')
  await pressByKey(page, /^evolve-confirm$/)
  await expect(page.getByTestId('evolution-show')).toBeVisible()
  await expect(page.getByTestId('evolve-skip')).toBeVisible()
  await page.keyboard.press('Escape')

  const after = (await page.getByTestId('evolved-name').getByRole('heading').textContent())!
  expect(after).not.toBe(before)
  await expect(page.getByTestId('evolve-done')).toBeFocused()
  await page.keyboard.press('Enter')
  // A hidden form writes its page first
  if (await page.getByTestId('lost-page').isVisible()) await page.keyboard.press('Enter')
  await expect(page.getByTestId('evolution-show')).toBeHidden()

  await expect(page.locator('h1')).toHaveText(after)
  await page.reload()
  await expect(page.locator('h1')).toHaveText(after)
  expect(problems).toEqual([])
})
