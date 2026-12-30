import { expect, test, type Locator, type Page } from '@playwright/test'
import { enroll } from './accounts'
import { playDrill } from './drill'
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

const news = (page: Page) => page.getByTestId('news-card')
// One card for all of it, once the last words have been read
async function hear(page: Page, ...names: string[]) {
  for (const name of names) await expect(news(page)).toContainText(name, { timeout: 15_000 })
  await page.getByTestId('news-later').click()
}
// Perrin leads there himself, so nothing pops up
async function expectOnlyTask(page: Page, task: string | RegExp) {
  await expectTask(page, task)
  await expect(news(page)).toHaveCount(0)
}
// Nobody comments on an answer while it is looked at
async function expectSilence(page: Page) {
  for (const part of ['news-card', 'guide-card', 'guide-token', 'coach-mark', 'lesson-offer']) await expect(page.getByTestId(part)).toHaveCount(0)
  await expect(page.getByTestId('guide-voice')).toHaveText('')
}

async function expectToFit(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect.soft(overflow, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(0)
}

// The step leads straight into its drill, and the drill on to the next step
async function finishDrill(page: Page, task: string) {
  await page.goto('/')
  await expect(page.getByTestId('hub-lesson')).toContainText(task)
  await page.getByTestId('hub-lesson').click()
  await playDrill(page)
  await expectToFit(page)
  await page.getByTestId('lesson-onward').click()
}

// A new account, from the beach to the first win
async function playTheFirstSteps(page: Page) {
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
  await expect(page.getByTestId('cove-story')).toContainText('Somebody sneezes', { timeout: 30_000 })
  await readOn(page)
  await expectOnlyTask(page, 'choose it')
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

  await expectOnlyTask(page, 'Pet your Familiar')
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

  await expectOnlyTask(page, 'Taking Turns')
  await page.goto('/')
  await expect(page.getByTestId('hub-tower')).toHaveAttribute('data-state', 'locked')
  await expectToFit(page)
  await finishDrill(page, 'Taking Turns')
  await expectOnlyTask(page, 'Sail to Drybell Cay')
  await expectToFit(page)
  await winTheLanding(page, async () => {
    // The drill said it already
    await expect(page.getByTestId('coach-mark')).toHaveCount(0)
    await attack(page)
    await page.reload()
  })

  await expectOnlyTask(page, 'befriend another driftkin')

  // Asked once, before the first search, and no is an answer
  await page.goto('/encounter')
  await gladeRests(page)
  await expect(offer(page)).toHaveAttribute('data-lesson', 'catching')
  await expectToFit(page)
  await page.getByTestId('offer-no').click()
  await page.reload()
  await expectTask(page, 'befriend another driftkin')
  await expect(offer(page)).toHaveCount(0)
}

test('a new account learns to look, choose, care and fight', async ({ page }) => playTheFirstSteps(page))

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true })
  test('a new account learns to look, choose, care and fight', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Sets its own size')
    await playTheFirstSteps(page)
  })
})

test('a second friend, a word from the captain, the first reward and the first wishes', async ({ page }) => {
  test.slow()
  await enroll(page, 'company')
  await page.goto('/')
  await page.getByTestId('hub-lesson').click()
  // The hollow tells its own story first
  await gladeRests(page)
  await expectHint(page, 'draw')
  await searchGlade(page)
  await expectHint(page, 'charm')
  await page.reload()
  await expect(page.getByTestId('encounter-card')).toBeVisible()
  await expectHint(page, 'charm')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('screen-encounter')).toBeVisible()
  await befriendUntil(page, guideOf(page).filter({ hasText: 'Your Word' }))
  await expect(news(page)).toHaveCount(0)
  await finishDrill(page, 'Your Word')
  await expect(page).toHaveURL(/\/journal/)
  await hear(page, 'The Almanac')
  await page.reload()
  await expectHint(page, 'claim')
  await page.locator('[data-guide="claim"]').first().click()
  await page.getByTestId('claim-close').click()

  await expectOnlyTask(page, 'Become Curious')
  await page.getByTestId('guide-go').click()
  await expect(page.getByTestId('screen-cove')).toBeVisible()
  for (const act of ['pet', 'play', 'talk']) await careFor(page, act)
  await page.reload()
  for (const act of ['rest', 'practise', 'feed']) await careFor(page, act)
  await expectTask(page, 'Befriend three kinds')
})

test('a third friend, three who fit together, and a win in the Arena', async ({ page }) => {
  test.slow()
  await enroll(page, 'crew')
  await page.goto('/encounter')
  await expectTask(page, 'Befriend three kinds')
  await befriendUntil(page, guideOf(page).filter({ hasText: 'One After Another' }))
  await finishDrill(page, 'One After Another')
  await expect(page.getByTestId('screen-prepare')).toBeVisible()
  await expectOnlyTask(page, 'Win a practice fight')
  await page.reload()
  await winInTheArena(page)
  await expectTask(page, 'beat Tollgrim')
})

test('the top of the bell tower, and the sky above it', async ({ page }) => {
  test.slow()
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
  await hear(page, 'Evolution')
  await finishDrill(page, 'Under a Changing Sky')
  await hear(page, 'The Spire', 'The Undertow')
  await page.goto('/')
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
  await page.keyboard.press('5')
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

test('what was done on another device is known here, without a window', async ({ page, browser }) => {
  await enroll(page, 'pages')
  await page.goto('/settings')
  await expectTask(page, 'Collect a reward in the Journal')
  const other = await browser.newPage({ storageState: await page.context().storageState({ indexedDB: false }) })
  await other.goto('/journal')
  await other.locator('[data-guide="claim"]').first().click()
  await expect(other.getByTestId('claim-result')).toBeVisible()
  await other.context().close()

  await page.reload()
  await expectOnlyTask(page, 'Become Curious')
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

async function befriendUntil(page: Page, reached: Locator) {
  // A second one of a kind changes nothing
  for (let caught = 0; caught < 9; caught++) {
    await gladeRests(page)
    if (!(await page.getByTestId('encounter-card').isVisible())) await searchGlade(page)
    await throwUntilCaught(page)
    await expectSilence(page)
    await page.goto('/encounter')
    await expect(guideOf(page)).toBeVisible()
    if (await reached.isVisible()) return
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
