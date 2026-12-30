import { expect, test, type Page } from '@playwright/test'
import { newName, PASSWORD } from './accounts'

const NEXT = 'louder harbour 9'
const see = (page: Page, id: string) => expect(page.getByTestId(id)).toBeVisible()
async function fill(page: Page, values: Record<string, string>) {
  for (const [id, value] of Object.entries(values)) await page.getByTestId(id).fill(value)
}
async function register(page: Page, username: string) {
  await page.goto('/')
  await page.getByTestId('auth-tab-register').click()
  await fill(page, { 'auth-username': username, 'auth-password': PASSWORD, 'auth-again': PASSWORD })
  await page.getByTestId('auth-submit').click()
}
async function logIn(page: Page, username: string, password: string) {
  await page.goto('/login')
  await page.getByTestId('auth-tab-login').click()
  await fill(page, { 'auth-username': username, 'auth-password': password })
  await page.getByTestId('auth-submit').click()
}
const look = async (page: Page, name: string) => { if (process.env.LOOK) await page.screenshot({ path: `${process.env.LOOK}/${test.info().project.name}-${name}.png` }) }
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

test('an account is made, lost, and won back with a code', async ({ page, browser }) => {
  const username = newName()
  await page.goto('/')
  await look(page, '1-title')
  await page.getByTestId('auth-tab-register').click()
  await fill(page, { 'auth-username': username, 'auth-password': PASSWORD, 'auth-again': 'something else' })
  await page.getByTestId('auth-submit').click()
  await expect(page.getByText('The two passwords are not the same')).toBeVisible()
  await look(page, '2-register')
  await fits(page)
  await page.getByTestId('auth-again').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()

  await see(page, 'screen-codes')
  const codes = await page.getByTestId('recovery-codes').locator('code').allInnerTexts()
  expect(codes).toHaveLength(6)
  await look(page, '3-codes')
  await fits(page)
  const file = page.waitForEvent('download')
  await page.getByTestId('codes-save').click()
  expect((await file).suggestedFilename()).toBe(`hollowtide-codes-${username}.txt`)
  await expect(page.getByTestId('codes-done')).toBeDisabled()
  await page.getByTestId('codes-kept').check()
  await page.getByTestId('codes-done').click()
  await see(page, 'screen-cove')

  // The session lasts, the codes are gone
  await page.reload()
  await see(page, 'screen-cove')
  await page.goto('/settings')
  await expect(page.getByTestId('codes-left')).toContainText('6 of 6 left')
  await look(page, '4-settings')
  await fits(page)

  const elsewhere = await (await browser.newContext()).newPage()
  await elsewhere.goto('/login')
  await elsewhere.getByTestId('auth-tab-login').click()
  await logIn(elsewhere, username, 'not the password')
  await expect(elsewhere.getByRole('alert')).toHaveText('Wrong name or password')
  await elsewhere.getByTestId('auth-lost').click()
  await fill(elsewhere, { 'auth-code': 'AAAA-BBBB-CCCC', 'auth-password': NEXT, 'auth-again': NEXT })
  await elsewhere.getByTestId('auth-submit').click()
  await expect(elsewhere.getByRole('alert')).toHaveText('That name and code do not belong together')
  await look(elsewhere, '5-recover')
  await elsewhere.getByTestId('auth-code').fill(codes[3]!.toLowerCase())
  await elsewhere.getByTestId('auth-submit').click()
  await see(elsewhere, 'screen-cove')

  // The first device hears of it without being touched
  await expect(page.getByTestId('auth-notice')).toContainText('session has ended')
  await look(page, '6-ended')
  await logIn(page, username, PASSWORD)
  await expect(page.getByText('Wrong name or password')).toBeVisible()
  await fill(page, { 'auth-password': NEXT })
  await page.getByTestId('auth-submit').click()
  await see(page, 'screen-cove')
  await elsewhere.context().close()
})

test('a name is taken once, and safety is looked after in Settings', async ({ page }) => {
  const username = newName()
  await register(page, username)
  await page.getByTestId('codes-later').click()
  await see(page, 'screen-cove')
  await page.goto('/settings')
  await expect(page.getByTestId('codes-left')).toContainText('have not said')

  await page.getByTestId('safety-codes').click()
  await page.getByTestId('safety-current').fill('not the password')
  await page.getByTestId('codes-renew').click()
  await expect(page.getByText('That is not your password')).toBeVisible()
  await page.getByTestId('safety-current').fill(PASSWORD)
  await page.getByTestId('codes-renew').click()
  await expect(page.getByTestId('recovery-codes').locator('code')).toHaveCount(6)
  await look(page, '7-new-codes')
  await page.getByTestId('codes-done').click()
  await expect(page.getByTestId('codes-left')).toContainText('6 of 6 left')

  await page.getByTestId('safety-password').click()
  await fill(page, { 'safety-current': PASSWORD, 'safety-new': NEXT, 'safety-again': NEXT })
  await look(page, '8-password')
  await page.getByTestId('safety-save').click()
  await expect(page.getByTestId('password-sheet')).toHaveCount(0)
  await page.reload()
  await see(page, 'screen-settings')

  await page.getByTestId('logout').click()
  await see(page, 'screen-auth')
  await page.getByTestId('auth-tab-register').click()
  await fill(page, { 'auth-username': username.toUpperCase(), 'auth-password': PASSWORD, 'auth-again': PASSWORD })
  await page.getByTestId('auth-submit').click()
  await expect(page.getByText('That name is already taken')).toBeVisible()
  await logIn(page, username, NEXT)
  await see(page, 'screen-cove')
})
