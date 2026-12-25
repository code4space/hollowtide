import { expect, type Page } from '@playwright/test'

const story = (page: Page) => page.getByTestId('cove-story-close')

// Reads whatever is being told
export async function readOn(page: Page) {
  await expect(page.locator('.cove-scene canvas')).toHaveAttribute('data-ready', 'true')
  await expect(async () => {
    if (await story(page).isVisible()) await story(page).click({ timeout: 1000 })
    await expect(story(page)).toBeHidden({ timeout: 700 })
  }).toPass({ timeout: 20_000 })
}

// Walks there from the list, as somebody without a mouse would
export async function goTo(page: Page, place: string) {
  await readOn(page)
  await page.getByTestId('cove-places').click()
  await page.locator(`[data-testid^="cove-go-${place}"]`).first().click()
}

export async function lookAt(page: Page, landmark: string) {
  const looked = page.waitForResponse((response) => response.url().endsWith('/guide/landmarks'))
  await goTo(page, `landmark:${landmark}`)
  await looked
  await story(page).click()
}

export async function kneelBy(page: Page) {
  // The wheel itself has no size, its buttons do
  const wheel = page.getByTestId('care-close')
  if (!(await wheel.isVisible())) await goTo(page, 'familiar:')
  await expect(wheel).toBeVisible()
}

export async function careFor(page: Page, act: string) {
  await kneelBy(page)
  // The wheel steps aside for the last answer
  await expect(page.getByTestId('cove-wheel')).not.toHaveAttribute('data-busy', 'true', { timeout: 15_000 })
  const answer = page.waitForResponse((response) => response.url().endsWith('/care'))
  await page.getByTestId(`care-${act}`).click()
  if (act === 'feed' || act === 'gift') await page.locator('[data-testid^="bag-"]:not([data-testid="bag-back"])').first().click()
  expect((await answer).ok()).toBe(true)
}
