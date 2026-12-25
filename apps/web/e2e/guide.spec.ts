import { expect, test, type Page } from '@playwright/test'
import { enroll } from './accounts'
import { attack, attackWell, playToTheEnd, register, throwUntilCaught, winTheLanding } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  // The page never asks for what is locked
  page.on('response', (response) => { if (response.status() === 403) problems.push(`403 ${response.url()}`) })
})
test.afterEach(() => expect(problems).toEqual([]))

const guideOf = (page: Page) => page.getByTestId('guide-card').or(page.getByTestId('guide-token'))
const expectTask = (page: Page, task: string | RegExp) => expect(guideOf(page)).toContainText(task)
const expectHint = (page: Page, hint: string) => expect(page.getByTestId('coach-mark')).toHaveAttribute('data-hint', hint)

// Cards come one after another, in this order
async function hear(page: Page, ...names: string[]) {
  for (const name of names) {
    await expect(page.getByTestId('news-card')).toContainText(name)
    await page.getByTestId('news-later').click()
  }
}

async function expectToFit(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect.soft(overflow, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(0)
}

// A new account, from the beach to the first win
async function playTheFirstFourSteps(page: Page) {
  test.slow()
  await register(page)
  await expectTask(page, 'Look at three things on the beach')
  await expectToFit(page)
  await page.getByTestId('landmark-boat').click()
  await expectTask(page, /1 ?\/ ?3/)
  await page.reload()
  await expectTask(page, /1 ?\/ ?3/)
  await page.getByTestId('landmark-bell').click()
  await expectTask(page, /2 ?\/ ?3/)
  await page.getByTestId('landmark-prints').click()

  await hear(page, 'Your first partner')
  await expectTask(page, 'choose it')
  await page.reload()
  await page.getByTestId('cove-starter').click()
  await expect(page.getByTestId('starter-card')).toHaveCount(3)
  await page.reload()
  await page.getByTestId('starter-pick-combat').click()
  await page.getByTestId('starter-confirm').click()

  await hear(page, 'Looking after a Familiar')
  await expect(page).toHaveURL(/\/cove$/)
  await expectHint(page, 'cove-pet')
  await expectToFit(page)
  await page.getByTestId('care-pet').click()
  await expect(page.getByTestId('coach-mark')).toHaveCount(0)
  await page.reload()
  await expectHint(page, 'cove-feed')
  await page.locator('[data-testid^="feed-"]').first().click()

  await hear(page, 'The harbour', 'Adventure')
  await expectTask(page, 'Sail to Drybell Cay')
  await page.goto('/')
  await expect(page.getByTestId('hub-tower')).toHaveAttribute('data-state', 'locked')
  await expectToFit(page)
  await page.getByTestId('hub-lesson').click()
  await expectTask(page, 'Sail to Drybell Cay')
  await expectToFit(page)
  await winTheLanding(page, async () => {
    await expectHint(page, 'turn-order')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('coach-mark')).toHaveCount(0)
    await expect(page.getByTestId('battle-menu-sheet')).toBeHidden()
    await attack(page)
    await page.reload()
  })

  await hear(page, 'Encounter', 'Collection')
  await expectTask(page, 'befriend another driftkin')
}

test('a new account learns to look, choose, care and fight', async ({ page }) => playTheFirstFourSteps(page))

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true })
  test('a new account learns to look, choose, care and fight', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Sets its own size')
    await playTheFirstFourSteps(page)
  })
})

test('a second friend, the first reward and the first wishes', async ({ page }) => {
  await enroll(page, 'company')
  await page.goto('/')
  await page.getByTestId('hub-lesson').click()
  await expectHint(page, 'draw')
  await page.getByTestId('draw-next').click()
  await expectHint(page, 'charm')
  await page.reload()
  await expect(page.getByTestId('encounter-card')).toBeVisible()
  await expectHint(page, 'charm')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('screen-encounter')).toBeVisible()
  await befriendUntil(page, 'The Journal')

  await page.getByTestId('news-go').click()
  await hear(page, 'The Almanac')
  await expect(page).toHaveURL(/\/journal/)
  await page.reload()
  await expectHint(page, 'claim')
  await page.locator('[data-guide="claim"]').first().click()
  await page.getByTestId('claim-close').click()

  await expect(page.getByTestId('news-card')).toContainText('Wishes and presents')
  await page.getByTestId('news-go').click()
  await expectTask(page, 'Become Curious')
  for (const act of ['pet', 'play', 'talk']) await careFor(page, `care-${act}`)
  await page.reload()
  for (const act of ['rest', 'practise']) await careFor(page, `care-${act}`)
  await careFor(page, /^feed-/)
  await expectTask(page, 'Befriend three kinds')
})

test('a third friend, and a win in the Arena', async ({ page }) => {
  test.slow()
  await enroll(page, 'crew')
  await page.goto('/encounter')
  await expectTask(page, 'Befriend three kinds')
  await befriendUntil(page, 'The Arena')
  await page.reload()
  await page.getByTestId('news-go').click()
  await expect(page.getByTestId('screen-prepare')).toBeVisible()
  await expectTask(page, 'Win a practice fight')
  await page.reload()
  await winInTheArena(page)
  await expectTask(page, 'beat Tollgrim')
})

test('the top of the bell tower', async ({ page }) => {
  await enroll(page, 'tollgrim')
  await page.goto('/')
  await page.getByTestId('hub-lesson').click()
  await page.getByTestId('start-bellfoot').check()
  await page.getByTestId('set-out').click()
  await travelTo(page, 'warden')
  await page.getByTestId('command-defend').click()
  await page.reload()
  await playToTheEnd(page, attackWell)
  await expect(page.getByRole('heading', { name: 'YOU WIN' })).toBeVisible()
  await expect(page.getByTestId('news-card')).toHaveCount(0)
  await page.getByTestId('result-home').click()
  await hear(page, 'Evolution', 'The Spire')
  await expect(page.getByTestId('hub-lesson')).toContainText('Reach a camp on Lanternmire')
  await expect(page.getByTestId('hub-tower')).toHaveAttribute('data-state', 'new')
})

test('the last camp, one goodbye, and then no guide at all', async ({ page }) => {
  test.slow()
  await enroll(page, 'lamps')
  await page.goto('/adventure')
  await expectTask(page, 'Reach a camp on Lanternmire')
  await page.getByTestId('island-lanternmire').click()
  await page.getByTestId('go-ashore').click()
  await page.getByTestId('set-out').click()
  await travelTo(page, 'alder')
  await playToTheEnd(page, attackWell)
  await page.getByTestId('result-map').click()
  await travelTo(page, 'sedge')
  await page.reload()
  await travelTo(page, 'osier')
  await page.getByTestId('choice-listen').click()
  await expect(page.getByTestId('node-result')).toBeVisible()
  await travelTo(page, 'hawthorn')

  await hear(page, 'Duels and friends', 'High Stakes', 'Tide events')
  await expect(page.getByTestId('news-card')).toContainText('Off you go, then')
  await page.getByTestId('news-goodbye').click()
  await page.goto('/journal?tab=lessons')
  await expect(page.getByTestId('lesson-lamps')).toBeVisible()
  await expect(page.getByTestId('lesson-ashore')).toBeVisible()
  await page.goto('/duel')
  await expect(page.getByTestId('duel-search')).toBeVisible()
  for (const part of ['news-card', 'guide-card', 'guide-token', 'coach-mark']) await expect(page.getByTestId(part)).toHaveCount(0)
})

test('locked addresses say what opens them, however they are reached', async ({ page }) => {
  await enroll(page, 'landing')
  const locked = page.getByTestId('screen-locked')
  for (const path of ['/encounter', '/collection', '/collection/1', '/prepare', '/journal?tab=daily', '/almanac', '/almanac/1', '/tower', '/duel', '/duel/battle']) {
    await page.goto(path)
    await expect(locked).toBeVisible()
    await expect(page.getByTestId('locked-first')).toBeVisible()
    await expectToFit(page)
  }

  await page.goto('/')
  await page.getByTestId('hub-tower').click()
  await expect(locked).toContainText('The Spire')
  await page.goBack()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
  await page.keyboard.press('4')
  await expect(locked).toContainText('Duels and friends')
  await page.reload()
  await expect(page.getByTestId('locked-first')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('locked-go')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('screen-adventure')).toBeVisible()
  await page.goBack()
  await expect(locked).toBeVisible()
})

test('what opened on another device is told here, and only once', async ({ page, browser }) => {
  await enroll(page, 'pages')
  await page.goto('/settings')
  await expectTask(page, 'Collect a reward in the Journal')
  const other = await browser.newPage({ storageState: await page.context().storageState({ indexedDB: false }) })
  await other.goto('/journal')
  await other.locator('[data-guide="claim"]').first().click()
  await expect(other.getByTestId('claim-result')).toBeVisible()
  await other.context().close()

  await page.reload()
  await hear(page, 'Wishes and presents')
  await page.reload()
  await expectTask(page, 'Become Curious')
  await expect(page.getByTestId('news-card')).toHaveCount(0)
})

test('the folded card stays folded, and works from the keyboard', async ({ page }) => {
  await enroll(page, 'landing')
  await page.goto('/settings')
  await page.getByTestId('guide-fold').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('guide-token')).toBeVisible()
  await page.reload()
  await page.getByTestId('guide-token').focus()
  await page.keyboard.press('Enter')
  await page.getByTestId('guide-go').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('screen-adventure')).toBeVisible()
})

async function befriendUntil(page: Page, news: string) {
  const card = page.getByTestId('news-card')
  // A second one of a kind changes nothing
  for (let caught = 0; caught < 9; caught++) {
    if (!(await page.getByTestId('encounter-card').isVisible())) await page.getByTestId('draw-next').click()
    await throwUntilCaught(page)
    await page.goto('/encounter')
    await expect(guideOf(page).or(card)).toBeVisible()
    if (await card.isVisible()) return expect(card).toContainText(news)
  }
  throw new Error('Never found another kind')
}

async function careFor(page: Page, control: string | RegExp) {
  const answer = page.waitForResponse((response) => response.url().endsWith('/care'))
  await page.getByTestId(control).first().click()
  await answer
}

// Two against three wins every second time
async function winInTheArena(page: Page) {
  for (let attempt = 0; attempt < 12; attempt++) {
    await page.goto('/prepare')
    await page.getByTestId('start-battle').click()
    await expect(page.getByTestId('screen-battle')).toBeVisible()
    await playToTheEnd(page, attackWell)
    const won = await page.getByRole('heading', { name: 'YOU WIN' }).isVisible()
    await page.goto('/settings')
    if (won) return
  }
  throw new Error('The Arena was never won')
}

async function travelTo(page: Page, node: string) {
  await page.getByTestId(`node-${node}`).click()
  await page.getByTestId('node-go').click()
}
