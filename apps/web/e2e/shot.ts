// node e2e/shot.ts <page> <out-prefix> [user] [widths], needs both dev servers
import { chromium } from '@playwright/test'

const BASE = process.env.GAME_URL ?? 'http://localhost:5300'
const [route = '', out = 'shot', user = 'demo', widths = '375,768,1440'] = process.argv.slice(2)
const HEIGHTS: Record<string, number> = { 375: 812, 768: 1024, 1440: 900 }

const browser = await chromium.launch()
await Promise.all(widths.split(',').map(async (width) => {
  const page = await browser.newPage({ viewport: { width: Number(width), height: HEIGHTS[width] ?? 900 }, hasTouch: Number(width) < 768 })
  page.on('console', (message) => message.type() === 'error' && !message.text().includes('401') && console.log(width, message.text()))
  await page.goto(`${BASE}/login`)
  await page.getByTestId('auth-username').fill(user)
  await page.getByTestId('auth-password').fill('long-enough-1')
  await page.getByTestId('auth-submit').click()
  await page.getByTestId('screen-hub').waitFor()
  await page.goto(`${BASE}/${route}`)
  // The live line never goes idle
  await page.waitForLoadState('load')
  await page.waitForTimeout(1500)
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (wide > 0) console.log(`${width}: page is ${wide}px too wide`)
  await page.screenshot({ path: `${out}-${width}.png`, fullPage: process.env.FULL === '1' })
}))
await browser.close()
