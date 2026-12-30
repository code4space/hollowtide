import { expect, test, type Browser, type Page } from '@playwright/test'
import { inviteOwner, PASSWORD } from './accounts'
import { watchPolicy } from './policy'
import { joinWithStarter } from './game'

const OWN = 'four quiet words here'
const see = (page: Page, id: string) => expect(page.getByTestId(id)).toBeVisible()
const look = async (page: Page, name: string) => { if (process.env.LOOK) await page.screenshot({ path: `${process.env.LOOK}/${test.info().project.name}-office-${name}.png` }) }
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
const toast = (page: Page, text: string | RegExp) => expect(page.locator('.toast').filter({ hasText: text }).first()).toBeVisible()

async function enterOffice(page: Page) {
  const name = `Keeper ${crypto.randomUUID().slice(0, 6)}`
  const code = await inviteOwner(name)
  await page.goto('/admin/setup')
  await page.getByTestId('adm-code').fill(code)
  await page.getByTestId('adm-password').fill(OWN)
  await page.getByTestId('adm-again').fill(OWN)
  await page.getByTestId('adm-enter').click()
  await see(page, 'adm-shell')
  return { name, code }
}
async function openPlayer(page: Page, username: string) {
  await page.goto('/admin/players')
  await page.getByTestId('adm-search').fill(username)
  await expect(page.getByTestId('adm-total')).toHaveText('1 player')
  await page.getByRole('link', { name: username }).click()
  await expect(page.getByTestId('adm-player-name')).toHaveText(username)
}
async function decide(page: Page, reason: string, confirm?: string) {
  await page.getByTestId('deed-reason').fill(reason)
  if (confirm) {
    await expect(page.getByTestId('deed-go')).toBeDisabled()
    await page.getByTestId('deed-confirm').fill(confirm)
  }
  await page.getByTestId('deed-go').click()
  await expect(page.getByTestId('deed-sheet')).toHaveCount(0)
}
async function playing(browser: Browser) {
  const player = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
  const username = await joinWithStarter(player)
  return { player, username }
}

test('a gift arrives in the game while the player looks on', async ({ page, browser }) => {
  const kept = watchPolicy(page)
  const [{ player, username }] = await Promise.all([playing(browser), enterOffice(page)])
  await look(page, '1-overview')
  await fits(page)
  await openPlayer(page, username)
  await look(page, '2-player')
  await fits(page)

  await page.getByTestId('file-tab-purse').click()
  const own = async (id: string) => Number((await page.getByTestId(`own-${id}`).innerText()).replaceAll(',', ''))
  const before = { dust: await own('dust'), pearl: await own('pearl') }
  await page.getByTestId('change-dust').fill('500')
  await page.getByTestId('change-pearl').fill('3')
  await page.getByTestId('purse-open').click()
  await expect(page.getByTestId('adm-changes')).toContainText((before.dust + 500).toLocaleString('en'))
  await look(page, '3-purse')
  await decide(page, 'Found a broken shell')
  await expect(page.getByTestId('own-dust')).toHaveText((before.dust + 500).toLocaleString('en'))
  // Heard at once, without a reload
  await toast(player, 'The harbour office sends you 3 Pearl Charms and 500 dust')

  await page.getByTestId('file-tab-familiars').click()
  await page.getByTestId('give-open').click()
  await page.getByTestId('species-search').fill('Cupidkodok')
  await page.getByTestId('species-list').getByRole('button', { name: /Cupidkodok/ }).click()
  await page.getByTestId('give-separate').check({ force: true })
  await page.getByTestId('shape-star').fill('3')
  await page.getByTestId('shape-level').fill('25')
  await look(page, '4-give')
  await page.getByTestId('give-next').click()
  await decide(page, 'Prize of the summer drawing')
  await expect(page.getByTestId('familiar-table')).toContainText('Cupidkodok')
  await look(page, '5-familiars')
  await fits(page)
  await toast(player, /Cupidkodok/)
  await player.goto('/collection')
  await expect(player.getByText('Cupidkodok').first()).toBeVisible()

  const row = page.getByTestId('familiar-table').locator('tr', { hasText: 'Cupidkodok' })
  await row.getByTestId('familiar-edit').click()
  await page.getByTestId('shape-role').fill('4')
  await look(page, '6-edit')
  await decide(page, 'As agreed')
  await expect(row).toContainText('4 / 1 / 1')
  await row.getByTestId('familiar-remove').click()
  await decide(page, 'Given to the wrong player')
  await expect(page.getByTestId('familiar-table')).not.toContainText('Cupidkodok')
  await player.reload()
  await expect(player.getByTestId('screen-collection')).toBeVisible()
  await expect(player.getByText('Cupidkodok')).toHaveCount(0)
  await page.getByTestId('familiars-away').check({ force: true })
  await page.getByTestId('familiar-return').click()
  await decide(page, 'It was the right one after all')
  await page.getByTestId('familiars-here').check({ force: true })
  await expect(row).toContainText('4 / 1 / 1')

  await page.getByTestId('file-tab-progress').click()
  await page.getByTestId('adm-islands').getByTestId('island-finish').first().click()
  await decide(page, 'Lost through a fault')
  await expect(page.getByTestId('adm-islands')).toContainText('Finished')
  await look(page, '7-progress')
  await fits(page)

  await page.getByTestId('file-tab-records').click()
  await expect(page.getByTestId('adm-entries').locator('> li')).toHaveCount(6)
  await expect(page.getByTestId('adm-entries')).toContainText('Prize of the summer drawing')
  await look(page, '8-records')
  await fits(page)
  await player.context().close()
  kept()
})

test('an account is suspended, let in again, helped, reset and brought back', async ({ page, browser }) => {
  const [{ player, username }] = await Promise.all([playing(browser), enterOffice(page)])
  await openPlayer(page, username)
  await page.getByTestId('file-tab-account').click()
  await look(page, '9-account')
  await fits(page)

  await page.getByTestId('status-suspended').click()
  await page.getByTestId('status-note').fill('Rude words in a duel')
  await look(page, '10-suspend')
  await decide(page, 'Two players wrote in', username)
  await expect(player.getByTestId('auth-notice')).toContainText('Rude words in a duel')
  const logIn = async (password: string) => {
    await player.getByTestId('auth-tab-login').click()
    await player.getByTestId('auth-username').fill(username)
    await player.getByTestId('auth-password').fill(password)
    await player.getByTestId('auth-submit').click()
  }
  await logIn(PASSWORD)
  await expect(player.getByTestId('screen-hub')).toHaveCount(0)
  await expect(player.getByText(/Rude words in a duel/).first()).toBeVisible()
  await page.getByTestId('status-active').click()
  await decide(page, 'Said sorry', username)
  await expect(page.getByTestId('adm-account-status')).toContainText('Active')
  await logIn(PASSWORD)
  await see(player, 'screen-hub')

  // Lost everything, and wrote to the office
  await page.getByTestId('recovery-open').click()
  await decide(page, 'Knew three of their Familiars')
  const code = await page.getByTestId('issued-code').innerText()
  await page.getByTestId('code-done').click()
  await player.goto('/settings')
  await player.getByTestId('logout').click()
  await player.getByTestId('auth-lost').click()
  await player.getByTestId('auth-username').fill(username)
  await player.getByTestId('auth-code').fill(code)
  await player.getByTestId('auth-password').fill('a brand new one 1')
  await player.getByTestId('auth-again').fill('a brand new one 1')
  await player.getByTestId('auth-submit').click()
  // The old codes ended with it
  await expect(player.getByTestId('recovery-codes').locator('code')).toHaveCount(6)
  await player.getByTestId('codes-kept').check()
  await player.getByTestId('codes-done').click()
  await see(player, 'screen-hub')

  await page.getByTestId('reset-open').click()
  await look(page, '11-reset')
  await decide(page, 'Asked to begin again', username)
  await see(player, 'screen-cove')
  await page.getByTestId('backup-restore').click()
  await decide(page, 'Changed their mind', username)
  await see(player, 'screen-hub')
  await expect(page.getByTestId('adm-reset').locator('tbody tr')).toHaveCount(2)
  await player.context().close()
})

test('nobody gets in without an office account', async ({ page, browser }) => {
  const [{ player, username }, { name, code }] = await Promise.all([playing(browser), enterOffice(page)])
  await player.goto('/admin/players')
  await see(player, 'adm-door')
  for (const path of ['players', 'overview', 'audit', 'staff', 'catalogue']) {
    expect((await player.request.get(`/api/admin/${path}`, { headers: { 'x-requested-with': 'office' } })).status()).toBe(401)
  }
  await player.getByTestId('adm-name').fill(name)
  await player.getByTestId('adm-password').fill('not the password')
  await player.getByTestId('adm-enter').click()
  await expect(player.getByRole('alert')).toBeVisible()
  await look(player, '12-door')
  await player.goto('/admin/setup')
  await player.getByTestId('adm-code').fill(code)
  await player.getByTestId('adm-password').fill(OWN)
  await player.getByTestId('adm-again').fill(OWN)
  await player.getByTestId('adm-enter').click()
  await expect(player.getByRole('alert').or(player.locator('.field-error')).first()).toBeVisible()

  // A helper reads and hands out codes, nothing more
  await page.getByTestId('adm-nav-staff').click()
  await page.getByTestId('staff-add').click()
  const helper = `Helper ${crypto.randomUUID().slice(0, 6)}`
  await page.getByTestId('staff-name').fill(helper)
  await decide(page, 'Helps on weekends')
  const theirs = await page.getByTestId('issued-code').innerText()
  await page.getByTestId('code-done').click()
  await expect(page.getByTestId('staff-table')).toContainText(helper)
  await look(page, '13-staff')
  await fits(page)
  await player.getByTestId('adm-code').fill(theirs)
  await player.getByTestId('adm-password').fill(OWN)
  await player.getByTestId('adm-again').fill(OWN)
  await player.getByTestId('adm-enter').click()
  await see(player, 'adm-shell')
  await expect(player.getByTestId('adm-nav-staff')).toHaveCount(0)
  await openPlayer(player, username)
  await player.getByTestId('file-tab-familiars').click()
  await see(player, 'familiar-table')
  await expect(player.getByTestId('give-open')).toHaveCount(0)

  // Locked out while signed in
  await page.locator('tr', { hasText: helper }).getByTestId('staff-active').click()
  await decide(page, 'Left the team')
  await player.reload()
  await see(player, 'adm-door')

  await page.getByTestId('adm-nav-records').click()
  await expect(page.getByTestId('adm-entries')).toContainText(`Invited ${helper}`)
  await look(page, '14-audit')
  await fits(page)
  await page.getByTestId('adm-signout').click()
  await see(page, 'adm-door')
  await page.goBack()
  await see(page, 'adm-door')
  await player.context().close()
})
