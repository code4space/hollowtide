import { expect, type Page } from '@playwright/test'

const next = (page: Page) => page.getByTestId('drill-next')
const strip = (page: Page) => page.getByTestId('drill-strip')
const cardsLit = (page: Page) => page.locator('.deck [data-card]:not([aria-disabled="true"])')
const unitsLit = (page: Page) => page.locator('[data-unit-button]:is([data-mark="main"], [data-mark="option"])')
const isAiming = async (page: Page) => (await page.locator('.deck[data-live="true"][data-step="target"]').count()) > 0
export const lessonEnd = (page: Page) => page.getByTestId('lesson-end')

// A page cannot be turned the moment it appears
const SETTLE_MS = 300
// A press that nothing answers is a bug, not a slow machine
const PRESS_MS = 10_000

// The words never lie on what they are about
const expectClear = (page: Page) => expect.poll(() => page.evaluate(() => {
  const card = document.querySelector('[data-testid="drill-card"]')?.getBoundingClientRect()
  const light = document.querySelector('[data-testid="drill-light"][data-on="true"] .drill-ring')?.getBoundingClientRect()
  if (!card) return true
  const isOnScreen = card.top >= 0 && card.bottom <= window.innerHeight
  const isOver = light && card.left < light.right && light.left < card.right && card.top < light.bottom && light.top < card.bottom
  return isOnScreen && !isOver
})).toBe(true)

export async function hearOut(page: Page) {
  await expect(next(page)).toBeVisible({ timeout: 20_000 })
  while (await next(page).isVisible()) {
    await expectClear(page)
    await page.waitForTimeout(SETTLE_MS)
    await next(page).click({ timeout: 2000 }).catch(() => undefined)
  }
}

// What may be pressed is bright, on the screen, and under nothing else
async function expectLight(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const ring = document.querySelector<SVGPathElement>('[data-testid="drill-light"] .drill-ring')
    const cards = [...document.querySelectorAll<HTMLElement>('.deck [data-card]:not([aria-disabled="true"])')]
    return cards.map((card) => {
      const { x, y, width, height } = card.getBoundingClientRect()
      const [atX, atY] = [x + width / 2, y + height / 2]
      const isOnTop = card.contains(document.elementFromPoint(atX, atY))
      return isOnTop && Boolean(ring?.isPointInFill(new DOMPoint(atX, atY)))
    })
  })).not.toContain(false)
}

// Tries what is lit, one way after the other. Tells whether the server took it
async function pressLit(page: Page, attempt: number) {
  if (await isAiming(page)) await page.keyboard.press('Escape')
  await expect(cardsLit(page).first()).toBeVisible()
  const cards = await cardsLit(page).count()
  const card = cardsLit(page).nth(attempt % cards)
  // This one only opens the commands
  if ((await card.getAttribute('data-card')) === 'captain') {
    await card.click({ timeout: PRESS_MS })
    return false
  }
  const answered = page.waitForResponse((response) => response.url().includes('/actions'), { timeout: 2 * PRESS_MS })
  await card.click({ timeout: PRESS_MS })
  if (await isAiming(page)) {
    const units = await unitsLit(page).count()
    await unitsLit(page).nth(Math.floor(attempt / cards) % units).click()
  } else if ((await card.getAttribute('data-armed', { timeout: 200 }).catch(() => null)) === 'true') {
    // A finger is asked again
    await card.click()
  }
  return (await answered).ok()
}

// A chosen card rises by this much
const LIFT = 6

// Why it was wrong never hides what may be right, nor what it speaks of
export const expectOpen = (page: Page) => expect.poll(() => page.evaluate((lift) => {
  const said = document.querySelector('[data-testid="drill-refusal"]')?.getBoundingClientRect()
  if (!said) return []
  const isUnder = ({ left, right, top, bottom }: DOMRect) => said.left < right && left < said.right && said.top < bottom && top + lift < said.bottom
  const shown = document.querySelectorAll('.deck [data-card]:not([aria-disabled="true"]), [data-unit-button], .plate, .drill-ask')
  return [...shown].filter((one) => isUnder(one.getBoundingClientRect())).map((one) => one.outerHTML.slice(0, 80))
}, LIFT)).toEqual([])

async function answer(page: Page) {
  await expectLight(page)
  for (let attempt = 0; attempt < 16; attempt++) {
    if (await pressLit(page, attempt)) return
    await expectOpen(page)
  }
  throw new Error(`Nothing that is lit answers "${await page.getByTestId('drill-task').innerText()}"`)
}

// Reads, does what is asked, and hits something when it is free
export async function playDrill(page: Page) {
  await expect(strip(page)).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('speed-skip').click()
  for (let turn = 0; turn < 60; turn++) {
    await expect(lessonEnd(page).or(next(page)).or(cardsLit(page).first()).first()).toBeVisible({ timeout: 20_000 })
    if (await lessonEnd(page).isVisible()) return
    if (await next(page).isVisible()) await hearOut(page)
    else if ((await strip(page).getAttribute('data-state')) === 'asks') await answer(page)
    else await pressLit(page, 0)
  }
  throw new Error('The drill did not end')
}
