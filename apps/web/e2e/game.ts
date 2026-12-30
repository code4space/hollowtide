import { expect, type Locator, type Page } from '@playwright/test'
import type { GachaState, OfferResult, RingView } from '@hollowtide/contracts'
import { enroll, newName, PASSWORD } from './accounts'

export async function register(page: Page) {
  const username = newName()
  await page.goto('/')
  await page.getByTestId('auth-tab-register').click()
  await page.getByTestId('auth-username').fill(username)
  await page.getByTestId('auth-password').fill(PASSWORD)
  await page.getByTestId('auth-again').fill(PASSWORD)
  await page.getByTestId('auth-submit').click()
  await page.getByTestId('codes-kept').check()
  await page.getByTestId('codes-done').click()
  // Everybody begins on the beach
  await expect(page.getByTestId('screen-cove')).toBeVisible()
  return username
}

// Text on the starter's button, name first
const starters = new WeakMap<Page, string>()

// An old hand, who has the guide behind them
export async function joinWithStarter(page: Page) {
  const username = await enroll(page)
  await page.addInitScript(() => { if (origin !== 'null') localStorage.setItem('glade.learnt', '["touch","hold"]') })
  await page.goto('/')
  await expect(page.getByTestId('screen-starter')).toBeVisible()
  const pick = page.getByTestId('starter-pick-combat')
  starters.set(page, await pick.innerText())
  await pick.click()
  await page.getByTestId('starter-confirm').click()
  await expect(page.getByTestId('screen-hub')).toBeVisible()
  return username
}

// The page listens again once nothing moves any more
export async function gladeRests(page: Page) {
  await expect(page.locator('.glade-foot[data-ready="true"][data-away="false"]')).toBeAttached({ timeout: 20_000 })
  // Told before the first search
  while (await page.getByTestId('arrival').isVisible()) await page.getByTestId(/^story-(next|end)$/).click({ timeout: 1000 }).catch(() => undefined)
}

export async function searchGlade(page: Page, { skip = true } = {}) {
  await gladeRests(page)
  const drawn = page.waitForResponse((response) => response.url().includes('/gacha/draw'))
  await page.getByTestId('draw-next').click()
  const leave = page.getByTestId('let-go')
  if (await leave.isVisible()) await leave.click()
  await drawn
  const card = page.getByTestId('encounter-card')
  // Somebody rare takes two taps
  while (skip && !(await card.isVisible())) await page.getByTestId('skip-search').click({ timeout: 1000 }).catch(() => undefined)
  await expect(card).toBeVisible({ timeout: 20_000 })
  await gladeRests(page)
}

// From inside, so no key lands on the next button
export const hammerSpace = (page: Page) => page.getByTestId('approach-stage').evaluate((stage) => {
  const hammer = setInterval(() => {
    if (!stage.isConnected) return clearInterval(hammer)
    stage.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }))
  }, 25)
})

export async function catchWithMoonCharm(page: Page) {
  await page.goto('/encounter')
  const name = page.getByTestId('encounter-card').getByRole('heading')
  // Another starter would only add a star
  for (let draws = 0; draws < 3; draws++) {
    await searchGlade(page)
    if (!starters.get(page)?.startsWith(await name.innerText())) break
  }
  await page.getByTestId('bait-moon').click()
  await hearAnswer(page)
  await expect(page.getByTestId('throw-result')).toHaveAttribute('data-caught', 'true')
}

// Whoever thinks and whoever joins has a scene, one press ends each of them
export async function hearAnswer(page: Page) {
  const result = page.getByTestId('throw-result')
  while (!(await result.isVisible())) await page.getByTestId('skip-answer').click({ timeout: 500 }).catch(() => undefined)
}

// Does what the lesson asks, until its rings are over
export const playLesson = (page: Page) => page.evaluate(async () => {
  const stage = document.querySelector<HTMLElement>('[data-testid="approach-stage"]')!
  const said = () => document.querySelector<HTMLElement>('[data-testid="approach-lesson"]')?.dataset.say
  while (stage.isConnected && said()) {
    if (said() === 'now') stage.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    if (said() === 'letGo') dispatchEvent(new PointerEvent('pointerup'))
    await new Promise(requestAnimationFrame)
  }
})

// Touches every honest ring at its moment and holds the long ones, on the clock of the page
export async function playRings(page: Page, rings: readonly RingView[]) {
  await expect(page.getByTestId('approach-stage')).toBeVisible()
  // Newcomers are shown how first
  await playLesson(page)
  await page.evaluate(async (notes) => {
    // The first ring opens after a breath of three beats
    const BREATH = 1260
    const stage = document.querySelector<HTMLElement>('[data-testid="approach-stage"]')!
    const beatsLeft = () => Number(document.querySelector('.approach-count')?.textContent ?? 0)
    const press = () => stage.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    const letGo = () => dispatchEvent(new PointerEvent('pointerup'))
    // A slow machine may miss the count, and with it these rings
    const isOver = () => !stage.isConnected
    while (!beatsLeft()) {
      if (isOver()) return
      await new Promise(requestAnimationFrame)
    }
    // The beat that begins right now is the only one with a known age
    const seen = beatsLeft()
    while (beatsLeft() === seen && !isOver()) await new Promise(requestAnimationFrame)
    const start = performance.now() - (3 - beatsLeft()) * (BREATH / 3)
    const until = (moment: number) => new Promise((go) => setTimeout(go, start + BREATH + moment - performance.now()))
    for (const { meets, hold } of notes) {
      await until(meets)
      press()
      if (hold) await until(meets + hold)
      letGo()
    }
  }, rings.filter(({ decoy }) => !decoy).map(({ meets, hold }) => ({ meets, hold })))
}

const BAITS = ['pearl', 'shell', 'reed', 'moon']

// The best bait there is and a good hand. Tells who joined
export async function throwUntilCaught(page: Page): Promise<string> {
  const canOffer = (charm: string) => page.getByTestId(`bait-${charm}`).isEnabled({ timeout: 1000 }).catch(() => false)
  for (let offers = 0; offers < 20; offers++) {
    await gladeRests(page)
    // Whoever got away makes room for the next one
    if (!(await page.getByTestId('encounter-card').isVisible())) await searchGlade(page)
    const [laid, answered] = ['approach', 'offer'].map((path) => page.waitForResponse((response) => response.url().endsWith(`/gacha/${path}`)))
    for (const charm of BAITS) {
      if (await canOffer(charm)) { await page.getByTestId(`bait-${charm}`).click(); break }
    }
    const { species, approach } = ((await (await laid!).json()) as GachaState).encounter!
    const { rings } = approach!
    if (rings.length) await playRings(page, rings)
    const { caught } = (await (await answered!).json()) as OfferResult
    await hearAnswer(page)
    await expect(page.getByTestId('throw-result').and(page.locator(`[data-caught="${caught}"]`))).toBeVisible()
    if (caught) return species.name
  }
  throw new Error('Never caught it')
}

// A new friend takes a free place by itself
export const seeDeckOf = (page: Page, size: number) => expect(page.getByRole('heading', { name: `Battle deck ${size}/3` })).toBeVisible()

export async function startBattle(page: Page, team = 1) {
  await page.goto('/prepare')
  await seeDeckOf(page, team)
  await page.getByTestId('start-battle').click()
  await expect(page.getByTestId('screen-battle')).toBeVisible()
}

export async function attack(page: Page) {
  await page.getByTestId('command-attack').click()
  await page.locator('[data-testid^="command-target-b"]').first().click()
}

export const readsInSheet = (page: Page) => page.viewportSize()!.width < 900

// A mouse picks at once, a thumb reads first and picks in the sheet
export async function pick(page: Page, tile: Locator) {
  await tile.click()
  if (!readsInSheet(page)) return
  await page.getByTestId('dossier-pick').click()
  await page.getByTestId('sheet-close').click()
  await expect(page.getByTestId('dossier-sheet')).toBeHidden()
}

// Brings along whoever has room in the deck
export async function fillDeck(page: Page) {
  await expect(page.getByTestId('start-battle')).toBeVisible()
  const tiles = page.getByTestId('pick-tile')
  await expect(tiles.first()).toBeVisible()
  const [picked, free] = ['true', 'false'].map((pressed) => tiles.and(page.locator(`[aria-pressed="${pressed}"]`)))
  while (await picked!.count() < Math.min(3, await tiles.count())) {
    const before = await picked!.count()
    await pick(page, free!.first())
    await expect(picked!).toHaveCount(before + 1)
  }
}

const STRONGEST_FIRST = ['ultimate', 'signature', 'element', 'knack']

// Whom the plates promise the most, as the drills teach it
async function aimWell(page: Page) {
  const targets = page.locator('[data-testid^="command-target-"]')
  const promised = (news: string) => page.getByTestId(/^unit-/).filter({ has: page.locator(`.outlook [data-kind="${news}"]`) }).locator(targets)
  for (const choice of [promised('fells'), promised('weak'), targets]) {
    if (await choice.first().isVisible()) return choice.first().click()
  }
}

// Strong moves first, as a person would
export async function attackWell(page: Page) {
  const ready = STRONGEST_FIRST.map((move) => page.locator(`[data-testid="command-${move}"]:not([aria-disabled])`))
  const open = await Promise.all(ready.map((move) => move.isVisible()))
  const ability = ready[open.indexOf(true)]
  await (ability ?? page.getByTestId('command-attack')).click()
  // A mouse fires at once when there is nobody to choose, a finger is asked again
  const armed = page.locator('.move-card[data-armed="true"]')
  if (await armed.isVisible()) await armed.click()
  else await aimWell(page)
}

// Attacks with 1 and Enter until somebody wins
export async function playWithKeys(page: Page) {
  const result = page.getByTestId('screen-result')
  const command = page.getByTestId('command-attack')
  await page.keyboard.press('r')
  await page.keyboard.press('r')
  await expect(page.getByTestId('speed-skip')).toHaveAttribute('aria-pressed', 'true')
  for (let turn = 0; turn < 120; turn++) {
    await expect(result.or(command)).toBeVisible()
    if (await result.isVisible()) return
    const answer = page.waitForResponse((response) => response.url().includes('/actions'))
    await page.keyboard.press('1')
    await page.keyboard.press('Enter')
    await answer
  }
  throw new Error('The battle did not end')
}

export async function playToTheEnd(page: Page, strike = attack) {
  await page.getByTestId('speed-skip').click()
  const result = page.getByTestId('screen-result')
  const command = page.getByTestId('command-attack')
  for (let turn = 0; turn < 120; turn++) {
    await expect(result.or(command)).toBeVisible()
    if (await result.isVisible()) return
    await strike(page)
  }
  throw new Error('The battle did not end')
}

// Losses teach, so a new team gets there
export async function winTheLanding(page: Page, inFirstFight = async () => {}) {
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.goto('/adventure')
    await page.getByTestId('set-out').click()
    await page.getByTestId('node-go').click()
    await expect(page.getByTestId('screen-battle')).toBeVisible()
    if (attempt === 0) await inFirstFight()
    await playToTheEnd(page, attackWell)
    const won = await page.getByRole('heading', { name: 'YOU WIN' }).isVisible()
    if (!won) await expect(page.getByText('The expedition ends here')).toBeVisible()
    await page.getByTestId('result-map').click()
    if (won) return
    await expect(page.getByTestId('set-out')).toBeVisible()
  }
  throw new Error('The landing was never won')
}
