import { expect, test, type Page } from '@playwright/test'
import { newName, PASSWORD, runInApi } from './accounts'
import { readsInSheet } from './game'

async function arrive(page: Page) {
  const username = newName()
  await runInApi('seed', username, PASSWORD, '60')
  await page.goto('/login')
  await page.getByTestId('auth-username').fill(username)
  await page.getByTestId('auth-password').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
}

// Every order the browser asked the server for
function ordersOf(page: Page) {
  const orders: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname.endsWith('/api/roster')) orders.push(`${url.searchParams.get('sort')} ${url.searchParams.get('way')}`)
  })
  return orders
}
function crashesOf(page: Page) {
  const crashes: string[] = []
  page.on('pageerror', ({ message }) => crashes.push(message))
  return crashes
}
const names = (page: Page, id: string) => page.getByTestId(id).evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('aria-label')!.split(',')[0]!))
const team = (page: Page) => page.getByTestId('tile-place').evaluateAll((signs) => signs.map((sign) => sign.textContent).sort().join(' '))

async function openShelves(page: Page, path = '/collection') {
  await page.goto(path)
  await expect(page.getByTestId(path === '/prepare' ? 'pick-tile' : 'creature-tile').first()).toBeVisible()
}
async function orderBy(page: Page, sort: string) {
  await page.getByTestId('roster-sort').click()
  await page.getByTestId(`roster-sort-${sort}`).click()
}

test('the order stays through a creature, the hub, battle prep, a reload and a new tab', async ({ page, context }) => {
  const crashes = crashesOf(page)
  await arrive(page)
  await openShelves(page)
  await orderBy(page, 'tier')
  await expect(page.getByTestId('roster-sort')).toHaveAttribute('aria-label', /Rarest first/)
  await expect(page.getByTestId('creature-tile').first()).toHaveAttribute('aria-label', /mythic, tier 8/)

  const orders = ordersOf(page)
  await page.getByTestId('creature-tile').first().click()
  await expect(page.getByTestId('screen-creature')).toBeVisible()
  await page.getByTestId('nav-back').click()
  await expect(page.getByTestId('creature-tile').first()).toHaveAttribute('aria-label', /tier 8/)
  await page.getByTestId('nav-back').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
  await openShelves(page, '/prepare')
  await expect(page.getByTestId('pick-tile').first()).toHaveAttribute('aria-label', /tier 8/)
  await page.reload()
  await expect(page.getByTestId('pick-tile').first()).toHaveAttribute('aria-label', /tier 8/)
  expect(new Set(orders)).toEqual(new Set(['tier down']))

  const other = await context.newPage()
  await openShelves(other)
  await expect(other.getByTestId('creature-tile').first()).toHaveAttribute('aria-label', /tier 8/)
  // The open tab follows
  await orderBy(other, 'name')
  await expect(page.getByTestId('roster-sort')).toHaveAttribute('aria-label', /A to Z/)
  expect(crashes).toEqual([])
})

test('filters leave the order alone, and the way back leads to the same shelf', async ({ page }) => {
  await arrive(page)
  await openShelves(page)
  await orderBy(page, 'name')
  await page.getByTestId('roster-way').click()
  const orders = ordersOf(page)
  const inSheet = !(await page.getByTestId('roster-role-Combat').isVisible())
  if (inSheet) await page.getByTestId('roster-filter').click()
  await page.getByTestId('roster-role-Combat').click()
  if (inSheet) await page.getByTestId('filter-sheet-done').click()
  await expect(page.getByTestId('chip-role')).toBeVisible()
  await expect(page.getByTestId('roster-count')).toHaveText(/^\d+ of \d+$/)
  // The old shelves stay until the new ones are here
  await expect(page.getByTestId('roster-grid')).toHaveAttribute('aria-busy', 'false')
  const shown = await names(page, 'creature-tile')
  expect(shown).toEqual([...shown].sort((a, b) => b.localeCompare(a)))

  const tile = page.getByTestId('creature-tile').nth(17)
  await tile.scrollIntoViewIfNeeded()
  const name = (await tile.getAttribute('aria-label'))!
  const top = await page.evaluate(() => window.scrollY)
  await tile.evaluate((link: HTMLElement) => link.click())
  await expect(page.getByTestId('screen-creature')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.getByTestId('nav-back').click()
  await expect(page.getByTestId('chip-role')).toBeAttached()
  // Browsers round to a pixel
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - top)).toBeLessThan(3)
  await expect(page.getByTestId('creature-tile').nth(17)).toHaveAttribute('aria-label', name)
  expect(new Set(orders)).toEqual(new Set(['name up']))

  await page.getByTestId('chip-role').click()
  await expect(page.getByTestId('chip-role')).toBeHidden()
  await page.getByTestId('roster-search').fill('zzzz')
  await expect(page.getByTestId('empty-state')).toBeVisible()
  await page.getByTestId('roster-search-clear').click()
  await expect(page.getByTestId('creature-tile').first()).toBeVisible()
})

test('a team is changed by a press, taken back and suggested', async ({ page }) => {
  await arrive(page)
  await openShelves(page, '/prepare')
  const free = page.getByTestId('pick-tile').and(page.locator('[aria-pressed="false"]'))
  const newcomer = free.nth(3)
  const name = (await newcomer.getAttribute('aria-label'))!.split(',')[0]!
  await newcomer.click()
  if (readsInSheet(page)) {
    await expect(page.getByTestId('dossier-sheet').getByRole('heading', { name })).toBeVisible()
    await page.getByTestId('swap-1').click()
    await page.getByTestId('sheet-close').click()
  } else {
    await expect(page.getByText(`Who makes room for ${name}?`).locator('visible=true').first()).toBeVisible()
    await page.getByTestId('berth-1').click()
  }
  await expect(page.getByTestId('berth-1')).toHaveAttribute('aria-label', new RegExp(`^${name}, place 2`))
  const undo = page.getByTestId('team-undo').last()
  await undo.click()
  await expect(page.getByTestId('berth-1')).not.toHaveAttribute('aria-label', new RegExp(`^${name},`))

  await page.getByTestId('suggest-team').click()
  await expect(page.getByTestId('team-note').first()).toBeVisible()
  await page.getByTestId('save-team').click()
  await expect(page.getByTestId('save-team')).toHaveText('Saved')
  const chosen = await page.getByTestId(/^berth-\d$/).evaluateAll((spots) => spots.map((spot) => spot.getAttribute('aria-label')!.split(',')[0]!))
  await openShelves(page, '/collection?team=1')
  await expect.poll(async () => (await names(page, 'creature-tile')).sort()).toEqual(chosen.sort())
  expect(await team(page)).toBe('1 2 3')
})

test('a mouse may drag, and keys do it all', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Needs a mouse and a keyboard')
  await arrive(page)
  await openShelves(page, '/prepare')
  // The rarest two are not in the first team
  await orderBy(page, 'tier')
  await expect(page.getByTestId('pick-tile').first()).toHaveAttribute('aria-label', /tier 8/)
  const free = page.getByTestId('pick-tile').and(page.locator('[aria-pressed="false"]'))
  const dragged = (await free.first().getAttribute('aria-label'))!.split(',')[0]!
  await free.first().dragTo(page.getByTestId('berth-0'))
  await expect(page.getByTestId('berth-0')).toHaveAttribute('aria-label', new RegExp(`^${dragged},`))

  await page.keyboard.press('u')
  await expect(page.getByTestId('berth-0')).not.toHaveAttribute('aria-label', new RegExp(`^${dragged},`))
  await page.keyboard.press('2')
  await expect(page.getByTestId('pick-tile').first()).toBeFocused()
  await page.keyboard.press('ArrowRight')
  const next = (await page.getByTestId('pick-tile').nth(1).getAttribute('aria-label'))!.split(',')[0]!
  await expect(page.getByTestId('dossier').getByRole('heading', { name: next })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('berth-1')).toHaveAttribute('aria-label', new RegExp(`^${next},`))
  await expect(page.getByTestId('pick-tile').nth(1)).toBeFocused()
})

test('a mouse reads about everybody without a click', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Needs a mouse')
  await arrive(page)
  await openShelves(page, '/prepare')
  const dossier = page.getByTestId('dossier')
  const before = await team(page)
  for (const at of [3, 6, 1]) {
    const tile = page.getByTestId('pick-tile').nth(at)
    const name = (await tile.getAttribute('aria-label'))!.split(',')[0]!
    await tile.hover()
    await expect(dossier.getByRole('heading', { name })).toBeVisible()
    await expect(dossier.getByRole('heading', { name: 'What it can do' })).toBeAttached()
  }
  expect(await team(page)).toBe(before)
})

test('a finger that taps only reads', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Needs a finger')
  await arrive(page)
  await openShelves(page, '/prepare')
  const tile = page.getByTestId('pick-tile').and(page.locator('[aria-pressed="false"]')).nth(4)
  await tile.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  const before = await team(page)
  await tile.tap()
  const sheet = page.getByTestId('dossier-sheet')
  await expect(sheet).toBeVisible()
  await expect(tile).toBeInViewport()
  await expect(page.getByTestId('dock-place-0')).toBeInViewport({ ratio: 1 })
  const first = await sheet.getAttribute('data-who')
  await page.getByTestId('sheet-next').tap()
  await expect(sheet).not.toHaveAttribute('data-who', first!)
  await page.getByTestId('sheet-close').tap()
  await expect(sheet).toBeHidden()
  expect(await team(page)).toBe(before)
})

test('two are put side by side', async ({ page }) => {
  await arrive(page)
  await openShelves(page)
  await page.getByTestId('roster-compare').click()
  const tiles = page.getByTestId('compare-tile')
  const [first, second] = [await tiles.nth(0).getAttribute('aria-label'), await tiles.nth(1).getAttribute('aria-label')]
  await tiles.nth(0).click()
  await tiles.nth(1).click()
  const sheet = page.getByTestId('compare-sheet')
  await expect(sheet.getByRole('heading', { name: first!.split(',')[0], exact: true })).toBeVisible()
  await expect(sheet.getByRole('heading', { name: second!.split(',')[0], exact: true })).toBeVisible()
  await expect(sheet.getByRole('heading', { name: 'Ultimate' })).toBeAttached()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page.getByTestId('creature-tile').first()).toBeVisible()
})
