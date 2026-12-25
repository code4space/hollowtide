import { expect, test, type Page } from '@playwright/test'
import { enroll } from './accounts'
import { careFor, goTo, kneelBy, lookAt, readOn } from './cove'
import { attack, attackWell, fillDeck, gladeRests, playToTheEnd, register, searchGlade, throwUntilCaught, winTheLanding } from './game'

let problems: string[]
test.beforeEach(({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  // The page never asks for what is locked
  page.on('response', (response) => { if (response.status() === 403) problems.push(`403 ${response.url()}`) })
})
test.afterEach(() => expect(problems).toEqual([]))

const guideOf = (page: Page) => page.getByTestId('guide-card').or(page.getByTestId('guide-token'))
const offer = (page: Page) => page.getByTestId('lesson-offer')
const expectTask = (page: Page, task: string | RegExp) => expect(guideOf(page)).toContainText(task)
const expectHint = (page: Page, hint: string) => expect(page.getByTestId('coach-mark')).toHaveAttribute('data-hint', hint)

// Cards come one after another, in this order
// News waits until the last words have been read
async function hear(page: Page, ...names: string[]) {
  for (const name of names) {
    await expect(page.getByTestId('news-card')).toContainText(name, { timeout: 15_000 })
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
  await lookAt(page, 'boat')
  await expectTask(page, /1 ?\/ ?3/)
  await page.reload()
  await expectTask(page, /1 ?\/ ?3/)
  await lookAt(page, 'bell')
  await expectTask(page, /2 ?\/ ?3/)
  await lookAt(page, 'prints')
  // The three arrive in their own time, with a story
  await expect(async () => {
    await readOn(page)
    await expect(page.getByTestId('news-card')).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 30_000 })

  await hear(page, 'Your first partner')
  await expectTask(page, 'choose it')
  await page.reload()
  await goTo(page, 'stranger:')
  await expect(page.getByTestId('cove-stranger')).toBeVisible()
  await expectToFit(page)
  await page.getByTestId('cove-stranger-close').click()
  await page.reload()
  await goTo(page, 'stranger:')
  await page.getByTestId('cove-choose').click()
  await expect(page.getByTestId('cove-story')).toContainText('that is that')
  await readOn(page)

  await hear(page, 'Looking after a Familiar')
  await expect(page).toHaveURL(/\/cove$/)
  await kneelBy(page)
  await expectHint(page, 'cove-pet')
  await expectToFit(page)
  await careFor(page, 'pet')
  await expect(page.getByTestId('coach-mark')).toHaveCount(0)
  await page.reload()
  await kneelBy(page)
  await expectHint(page, 'cove-feed')
  await careFor(page, 'feed')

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

  await hear(page, 'Encounter', 'Collection', 'Your commands')
  await expectTask(page, 'befriend another driftkin')

  // Asked once where it matters, and no is an answer
  await page.goto('/adventure')
  await expect(offer(page)).toHaveAttribute('data-lesson', 'captain')
  await expectToFit(page)
  await page.getByTestId('offer-no').click()
  await page.reload()
  await expectTask(page, 'befriend another driftkin')
  await expect(offer(page)).toHaveCount(0)
  await page.goto('/encounter')
  await expect(offer(page)).toHaveAttribute('data-lesson', 'catching')
  await page.getByTestId('offer-yes').click()
  await expect(page.getByTestId('screen-catching-lesson')).toBeVisible()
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
  await searchGlade(page)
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
  for (const act of ['pet', 'play', 'talk']) await careFor(page, act)
  await page.reload()
  for (const act of ['rest', 'practise', 'feed']) await careFor(page, act)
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
  await expect(offer(page)).toHaveAttribute('data-lesson', 'turns')
  await page.getByTestId('offer-no').click()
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
  await expect(page.getByTestId('node-sedge')).toHaveAttribute('data-state', 'here')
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
    await gladeRests(page)
    if (!(await page.getByTestId('encounter-card').isVisible())) await searchGlade(page)
    await throwUntilCaught(page)
    await page.goto('/encounter')
    await expect(guideOf(page).or(card)).toBeVisible()
    if (await card.isVisible()) return expect(card).toContainText(news)
  }
  throw new Error('Never found another kind')
}

async function winInTheArena(page: Page) {
  for (let attempt = 0; attempt < 8; attempt++) {
    await page.goto('/prepare')
    await fillDeck(page)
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
