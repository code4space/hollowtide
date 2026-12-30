import { expect, test } from '@playwright/test'
import { enterDuelist, healthOf, inBattle, meetByCode, strike, whoseTurn, type Duelist } from './duelists'

// Two browsers each, so one after another
test.describe.configure({ mode: 'default' })

let a: Duelist
let b: Duelist
test.beforeEach(async ({ browser, contextOptions, viewport, hasTouch, isMobile }) => {
  test.slow()
  const options = { ...contextOptions, viewport, hasTouch, isMobile }
  ;[a, b] = await Promise.all([enterDuelist(browser, options), enterDuelist(browser, options)])
})
test.afterEach(async () => {
  await Promise.all([a, b].map(({ page }) => page.context().close()))
  expect([...a.problems, ...b.problems]).toEqual([])
})

test('two friends fight a full duel, and one of them drops out and returns', async () => {
  await Promise.all([a, b].map(({ page }) => page.goto('/duel')))
  await a.page.getByTestId('friend-name').fill(b.name)
  await a.page.getByTestId('friend-add').click()
  await b.page.getByTestId('friend-accept').click()
  await b.page.goto('/')
  await a.page.getByTestId('friend-invite').click()
  await b.page.getByTestId('notice-call').getByRole('link', { name: 'Answer' }).click()
  await b.page.getByTestId('call-accept').click()
  await inBattle(a, b)

  for (let turn = 0; turn < 5; turn++) expect(await strike((await whoseTurn(a, b))[0])).toBe(200)
  await whoseTurn(a, b)

  const before = await healthOf(b).allTextContents()
  await b.page.goto('about:blank')
  await expect(a.page.getByTestId('opponent-away')).toBeVisible()
  await b.page.goto('/')
  await b.page.getByTestId('hub-return-duel').click()
  await expect(b.page.getByTestId('screen-battle')).toBeVisible()
  await expect(healthOf(b)).toHaveText(before)
  await expect(a.page.getByTestId('opponent-away')).toBeHidden()

  const result = a.page.getByTestId('screen-result')
  for (let turn = 0; turn < 120 && !(await result.isVisible()); turn++) {
    const command = [a, b].map(({ page }) => page.getByTestId('command-attack'))
    await expect(result.or(command[0]!).or(a.page.getByTestId('battle-waiting'))).toBeVisible()
    if (await command[0]!.isVisible()) await strike(a)
    else if (await command[1]!.isVisible()) await strike(b)
  }
  const titles = await Promise.all([a, b].map(({ page }) => page.getByTestId('screen-result').getByRole('heading', { level: 1 }).innerText()))
  expect(titles.sort()).toEqual(['YOU LOSE', 'YOU WIN'])
  await expect(b.page.getByTestId('duel-verdict')).toContainText(a.name)
})

test('the server refuses an illegal move, and the duel goes on', async () => {
  await meetByCode(a, b)
  const [active, waiting] = await whoseTurn(a, b)
  const { page } = active
  const before = await healthOf(active).allTextContents()
  const own = await page.locator('.unit[data-side="0"]').first().getAttribute('data-testid')
  const send = (action: object) => page.route('**/api/duels/*/actions', (route) =>
    route.continue({ postData: JSON.stringify({ ...route.request().postDataJSON(), action }) }), { times: 1 })

  // Hitting your own team, then an ultimate without momentum
  await send({ type: 'attack', target: own!.replace('unit-', '') })
  expect(await strike(active)).toBe(422)
  await expect(page.getByRole('alert')).toBeVisible()
  await send({ type: 'ultimate', target: 'b0' })
  expect(await strike(active)).toBe(422)
  await expect(healthOf(active)).toHaveText(before)
  expect(await strike(active)).toBe(200)
  await expect(waiting.page.locator('.plate-numbers')).not.toHaveText(before)
})

test('a ranked duel ends with a forfeit and moves both ratings', async ({ isMobile }) => {
  test.skip(isMobile, 'One queue for everyone, so one pair at a time')
  await Promise.all([a, b].map(({ page }) => page.goto('/duel')))
  for (const { page } of [a, b]) await page.getByTestId('duel-search').click()
  await inBattle(a, b)
  await strike((await whoseTurn(a, b))[0])
  await a.page.getByTestId('forfeit').click()
  await a.page.getByTestId('forfeit-confirm').click()
  await expect(a.page.getByRole('heading', { name: 'YOU LOSE' })).toBeVisible()
  await expect(b.page.getByRole('heading', { name: 'YOU WIN' })).toBeVisible()
  await expect(a.page.getByTestId('rating-change')).toHaveText('Rating 984 -16')
  await expect(b.page.getByTestId('rating-change')).toHaveText('Rating 1016 +16')
  await expect(b.page.getByTestId('duel-verdict')).toContainText('gave up')
  await b.page.getByTestId('result-duels').click()
  await expect(b.page.getByTestId('duel-rating')).toHaveText('1016')
  await expect(b.page.getByTestId('duel-record')).toHaveText('1')
})

test('a silent player defends when the clock runs out', async ({ isMobile }) => {
  test.skip(isMobile, 'The real clock is slow, once is enough')
  await meetByCode(a, b)
  const [silent, waiting] = await whoseTurn(a, b)
  await expect(silent.page.getByTestId('turn-clock')).toHaveAttribute('data-hurry', 'true', { timeout: 45_000 })
  await expect(silent.page.getByTestId('missed-turn')).toContainText('2 more in a row', { timeout: 20_000 })
  await expect(waiting.page.getByTestId('rival-missed')).toBeVisible()
  expect(await strike((await whoseTurn(a, b))[0])).toBe(200)
})
