import type { Page } from '@playwright/test'
import type { VowStandView } from '@hollowtide/contracts'
import type { GameServer, Scene } from './server.ts'

interface Tools { snap: (label?: string) => Promise<void>; server: GameServer; shape: string }
interface Shot { at: string; fight?: Scene; fighting?: boolean; speed?: '1x' | '2x' | 'skip'; steps: (page: Page, tools: Tools) => Promise<void> }

const tap = (page: Page, id: string) => page.getByTestId(id).first().click()
const rest = (page: Page, ms = 700) => page.waitForTimeout(ms)
const ready = async (page: Page) => {
  await page.getByTestId('open-ideas').first().waitFor({ timeout: 60_000 })
  await rest(page, 1200)
}
const ideas = async (page: Page) => {
  await ready(page)
  await tap(page, 'open-ideas')
  await page.getByTestId('ideas-board').waitFor()
  await rest(page)
}
const fight = async (page: Page) => {
  await page.getByTestId('screen-battle').waitFor({ timeout: 60_000 })
  await rest(page, 1500)
}
const down = (page: Page, by: number) => page.evaluate((amount) => {
  const inner = [...document.querySelectorAll<HTMLElement>('dialog[open] *, [role="dialog"] *')].filter((one) => one.scrollHeight > one.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(one).overflowY))
  const [largest] = inner.sort((a, b) => b.clientHeight - a.clientHeight)
  ;(largest ?? document.scrollingElement!).scrollBy(0, amount)
}, by)

const NOBODY_FALLS = { id: 'nobodyFalls', name: 'Nobody Falls', text: 'All three are still standing at the end.' } as const
const vow = (state: VowStandView['state'], gauge: VowStandView['gauge'] = null): VowStandView => ({ ...NOBODY_FALLS, state, gauge })
const trial = (more: Scene = {}): Scene => ({ mode: 'trial', mate: 'blocked', team: ['slagbuck', 'cairnox', 'medusong'], foes: ['Forgehorn', 'Wreckluse', 'Regalamp'], vow: () => vow('open'), ...more })
const verdict = (passed: boolean, kept: boolean, text: string) => ({ creatureId: 'slagbuck', name: 'Slagbuck', into: 'Forgehorn', passed, kept, text })

export const SCENES: Record<string, Shot> = {
  prepare: { at: '/prepare', steps: async (page, { snap }) => {
    await ready(page)
    await snap()
    await page.getByTestId('own-shape').first().scrollIntoViewIfNeeded().catch(() => {})
    await rest(page, 300)
    await snap('shape')
  } },
  ideas: { at: '/prepare', steps: async (page, { snap }) => {
    await ideas(page)
    await snap()
    await down(page, 500)
    await rest(page, 300)
    await snap('more')
  } },
  plan: { at: '/prepare', steps: async (page, { snap }) => {
    await ideas(page)
    await tap(page, 'idea-balanced')
    await page.getByTestId('plan').waitFor()
    await rest(page)
    await snap()
    await tap(page, 'tie-1')
    await rest(page, 300)
    await snap('tie')
    await page.evaluate(() => document.querySelectorAll('details').forEach((one) => { one.open = true }))
    await down(page, 480)
    await rest(page, 300)
    await snap('more')
    await down(page, 600)
    await rest(page, 300)
    await snap('end')
  } },
  compare: { at: '/prepare', steps: async (page, { snap }) => {
    await ideas(page)
    await page.getByRole('tab', { name: /Compare/ }).click()
    await rest(page)
    await snap()
    await down(page, 500)
    await rest(page, 300)
    await snap('more')
  } },
  dryrun: { at: '/prepare', steps: async (page, { snap }) => {
    await ready(page)
    await tap(page, 'try-team')
    await rest(page, 900)
    await snap('running')
    await rest(page, 2200)
    await snap('result')
  } },
  kept: { at: '/prepare', steps: async (page, { snap }) => {
    await ideas(page)
    await page.getByRole('tab', { name: /Kept/ }).click()
    await rest(page)
    await snap()
    await down(page, 500)
    await rest(page, 300)
    await snap('more')
  } },
  helm: { at: '/battle', fighting: true, steps: async (page, { snap }) => {
    await fight(page)
    await snap('off')
    await tap(page, 'mate-button')
    await rest(page, 400)
    await snap('board')
    await tap(page, 'stance-aggressive')
    await rest(page, 300)
    await snap('called')
    await page.waitForFunction(() => document.querySelector('[data-testid="mate-note"]')?.textContent !== 'I have the wheel.', undefined, { timeout: 20_000 })
    await rest(page, 500)
    await snap('playing')
    await page.keyboard.press('Escape')
    await rest(page, 150)
    await snap('released')
  } },
  helmBlocked: { at: '/battle', fighting: true, fight: trial(), steps: async (page, { snap }) => {
    await fight(page)
    await tap(page, 'mate-button')
    await rest(page, 400)
    await snap()
  } },
  vow: { at: '/battle', fighting: true, fight: trial({ vow: () => ({ id: 'swallowTheDark', name: 'Swallow the Dark', text: 'Set off three reactions before it ends.', state: 'open', gauge: { value: 1, max: 3 } }) }), steps: async (page, { snap }) => {
    await fight(page)
    await snap()
  } },
  vowKept: { at: '/battle', fighting: true, speed: '2x', fight: trial({ vow: (_state, turns) => vow(turns > 0 ? 'kept' : 'open') }), steps: async (page, { snap }) => {
    await fight(page)
    await page.keyboard.press('1')
    await page.keyboard.press('Enter')
    await page.getByTestId('vow-news').waitFor({ timeout: 20_000 })
    await rest(page, 250)
    await snap()
  } },
  vowBroken: { at: '/battle', fighting: true, speed: '2x', fight: trial({ vow: (_state, turns) => vow(turns > 0 ? 'broken' : 'open') }), steps: async (page, { snap }) => {
    await fight(page)
    await page.keyboard.press('1')
    await page.keyboard.press('Enter')
    await page.getByTestId('vow-news').waitFor({ timeout: 20_000 })
    await rest(page, 250)
    await snap()
  } },
  leaveTrial: { at: '/battle', fighting: true, fight: trial(), steps: async (page) => {
    await fight(page)
    await tap(page, 'forfeit')
    await rest(page, 400)
  } },
}

const ending = (won: 0 | 1, result: ReturnType<typeof verdict>, state: VowStandView['state']): Shot => ({
  at: '/battle', fighting: true, speed: 'skip', fight: trial({ vow: () => vow(state), verdict: result }),
  steps: async (page, { snap, server }) => {
    await fight(page)
    // Whatever comes next ends it
    const answer = server.end
    await page.unroute((url) => url.pathname.startsWith('/api/')).catch(() => {})
    await page.route('**/api/battles/b1/actions', (route) => route.fulfill({ json: answer(won) }))
    await page.keyboard.press('1')
    await page.keyboard.press('Enter')
    await page.getByTestId('trial-verdict').waitFor({ timeout: 20_000 })
    await rest(page, 3200)
    await snap()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await rest(page, 300)
    await snap('end')
  },
})
SCENES.passed = ending(0, verdict(true, true, 'All three are still standing, and the water has nothing left to show you.'), 'kept')
SCENES.broken = ending(0, verdict(false, false, 'You won, but Medusong fell in the fourth round. Keep a mending turn back for whoever is lowest.'), 'broken')
SCENES.lost = ending(1, verdict(false, true, 'Nobody can stand still for that long. The vow was not the trouble this time, their second round was.'), 'open')
