// Plays the page of a Familiar against a real server, with pictures on the way
// Usage: node tools/growth/real.ts <folder> <username> <password> [size] [steps]
// Steps like those of shoot.ts, and: go:<path>, twice:<testid>, find:<start of ids>, text:<testid>, where:
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const [folder = '.', username = '', password = '', size = 'phone', ...steps] = process.argv.slice(2)
const [width, height] = size === 'phone' ? [375, 812] : [1280, 800]
const BASE = process.env.WEB_URL ?? 'http://localhost:5348'

mkdirSync(folder, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height }, hasTouch: size === 'phone' })
page.on('pageerror', (error) => console.log('PROBLEM', error.message))
page.on('response', (answer) => { if (answer.url().includes('/api/') && answer.status() >= 400) console.log('REFUSED', answer.status(), answer.request().method(), new URL(answer.url()).pathname) })
await page.goto(`${BASE}/login`)
await page.getByTestId('auth-username').fill(username)
await page.getByTestId('auth-password').fill(password)
await page.getByTestId('auth-submit').click()
await page.getByTestId('screen-hub').waitFor({ timeout: 90_000 })

for (const step of steps) {
  const [what = '', ...rest] = step.split(':')
  const words = rest.join(':')
  const at = (id: string) => page.getByTestId(id).first()
  if (what === 'go') await page.goto(`${BASE}${words}`)
  if (what === 'click') await at(words).click()
  if (what === 'twice') await at(words).dblclick()
  if (what === 'find') console.log(words, await page.locator(`[data-testid^="${words}"]`).evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.testid).join(' ')))
  if (what === 'press') await page.keyboard.press(words)
  if (what === 'wait') await page.waitForTimeout(Number(words))
  if (what === 'see') await at(words).waitFor({ timeout: 60_000 })
  if (what === 'text') console.log(`${words}: ${(await at(words).innerText()).replace(/\s+/g, ' ')}`)
  if (what === 'where') console.log(`at ${new URL(page.url()).pathname}`)
  if (what === 'scroll') await at(words).evaluate((element) => element.scrollIntoView({ block: 'center' }))
  if (what === 'shot') await page.screenshot({ path: `${folder}/${words}.png` })
  if (what === 'whole') await page.screenshot({ path: `${folder}/${words}.png`, fullPage: true })
}
await browser.close()
