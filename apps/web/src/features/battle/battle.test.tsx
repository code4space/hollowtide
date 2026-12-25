import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeBattle, makeUnit, mockApi, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

// Browsers click the focused button on Enter
function press(key: string) {
  const target = document.activeElement ?? document.body
  const unused = fireEvent.keyDown(target, { key })
  if (key === 'Enter' && unused && target instanceof HTMLButtonElement) fireEvent.click(target)
}

async function enterBattle(battle = makeBattle()) {
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => ({ body: { battle } }),
    'POST battles/b1/actions': () => ({ body: { battle: { ...battle, version: 2 }, events: [] } }),
  })
  renderApp('/battle')
  await screen.findByTestId('command-attack')
  await act(async () => {})
  return () => calls.find((call) => call.key === 'POST battles/b1/actions')?.body
}
const chosen = () => document.querySelector('.move-card[data-on="true"]')?.getAttribute('data-testid')

describe('the sign above a foe', () => {
  const foeWith = (patch: Partial<Parameters<typeof makeUnit>[2]>) => makeBattle({ units: [makeUnit('hero', 0), makeUnit('foe', 1, patch)] })
  it('admits when a plan fell through', async () => {
    await enterBattle(foeWith({ intent: { label: 'Thinking again', targetId: null, danger: 'low', unsure: true } }))
    expect(document.querySelector('p.intent-rest')?.textContent).toBe('Thinking again')
    expect(document.querySelector('.intent-aim, .aimed-by')).toBeNull()
  })
  it('announces nothing for somebody asleep', async () => {
    await enterBattle(foeWith({ intent: { label: 'Strike', targetId: 'hero', danger: 'high' }, status: { kind: 'sleep', turns: 2 } }))
    expect(document.querySelector('p.intent-rest')?.textContent).toBe('Asleep')
    expect(screen.queryByText('Strike', { selector: '.intent-name' })).toBeNull()
    expect(document.querySelector('.aimed-by')).toBeNull()
  })
})

describe('the rope of turns', () => {
  const beads = () => [...document.querySelectorAll('.turn-rope li')].map((bead) => bead.getAttribute('title'))
  it('shows the next round as it will be, with as many beads as fighters', async () => {
    await enterBattle(makeBattle({ order: ['foe', 'hero', 'tank'], nextOrder: ['tank', 'foe', 'hero'] }))
    expect(beads()).toEqual(['hero', 'tank', 'Round 2', 'tank'])
  })
})

describe('battle by keyboard', () => {
  it('walks over cards and targets and attacks', async () => {
    const sent = await enterBattle()
    press('1')
    press('Escape')
    expect(chosen()).toBe('command-attack')
    press('d')
    expect(chosen()).not.toBe('command-attack')
    press('a')
    expect(chosen()).toBe('command-attack')
    press('Enter')
    expect(screen.queryByTestId('command-target-foe')).not.toBeNull()
    const first = document.activeElement?.getAttribute('data-testid')
    press('ArrowRight')
    const second = document.activeElement?.getAttribute('data-testid')
    expect(second).not.toBe(first)
    press('Enter')
    await waitFor(() => expect(sent()).toEqual({ version: 1, action: { type: 'attack', target: second?.replace('command-target-', '') } }))
  })

  it('guards only on the second press', async () => {
    const sent = await enterBattle()
    press('5')
    expect(sent()).toBeUndefined()
    press('Enter')
    await waitFor(() => expect(sent()).toEqual({ version: 1, action: { type: 'defend' } }))
  })

  it('reads about anyone without spending the turn', async () => {
    const sent = await enterBattle()
    press('e')
    press('i')
    expect((await screen.findByRole('dialog')).textContent).toContain('Fights harder when hurt.')
    expect(sent()).toBeUndefined()
  })

  it('opens the menu when there is nothing to step back from', async () => {
    await enterBattle()
    press('1')
    press('Escape')
    expect(screen.queryByTestId('battle-menu-sheet')).toBeNull()
    press('Escape')
    // Arrows must work inside sheets
    expect((await screen.findByTestId('battle-menu-sheet')).closest('[data-own-arrows]')).toBeNull()
  })
})

describe('battle screen', () => {
  it('limits targets to a taunting enemy and plays number keys', async () => {
    const taunting = makeBattle()
    taunting.units[2] = makeUnit('tank', 1, {
      effects: { ...makeUnit('tank', 1).effects, taunting: true },
    })
    const next = { ...taunting, version: 2 }
    const calls = mockApi({
      ...signedInHandlers,
      'GET battles/active': () => ({ body: { battle: taunting } }),
      'POST battles/b1/actions': () => ({ body: { battle: next, events: [{ t: 'miss', unit: 'tank' }] } }),
    })
    renderApp('/battle')

    await screen.findByTestId('command-attack')
    // attach the key listener first
    await act(async () => {})
    press('1')
    expect(screen.queryByTestId('command-target-tank')).not.toBeNull()
    expect(screen.queryByTestId('command-target-foe')).toBeNull()
    press('Escape')
    expect(screen.queryByTestId('command-target-tank')).toBeNull()
    press('1')
    press('1')

    await waitFor(() => expect(screen.getByTestId('battle-log').textContent).toContain('avoided'))
    expect(calls.find((call) => call.key === 'POST battles/b1/actions')?.body).toEqual({
      version: 1,
      action: { type: 'attack', target: 'tank' },
    })
  })

  it('resumes from the server on a version conflict', async () => {
    let version = 1
    const calls = mockApi({
      ...signedInHandlers,
      'GET battles/active': () => ({ body: { battle: makeBattle({ version, round: version }) } }),
      'POST battles/b1/actions': () => {
        version = 5
        return { status: 409, body: { error: { code: 'stale', message: 'stale' } } }
      },
    })
    renderApp('/battle')

    fireEvent.click(await screen.findByTestId('command-defend'))
    await screen.findByText(/Resumed from the server/)
    expect(screen.getByText(/Round 5/)).toBeTruthy()
    expect(calls.filter((call) => call.key === 'GET battles/active').length).toBeGreaterThan(1)
  })

  it('offers a way out when the reply to the last blow was lost', async () => {
    let over = false
    mockApi({
      ...signedInHandlers,
      'GET battles/active': () => ({ body: { battle: over ? null : makeBattle() } }),
      'POST battles/b1/actions': () => {
        over = true
        return { status: 409, body: { error: { code: 'battle_over', message: 'over' } } }
      },
    })
    renderApp('/battle')

    fireEvent.click(await screen.findByTestId('command-defend'))
    await screen.findByText(/Anything you earned was saved/)
    expect(screen.getByRole('link', { name: 'Back to the harbour' })).toBeTruthy()
    expect(screen.queryByTestId('command-defend')).toBeNull()
  })

  it('shows rewards and the exile notice after a loss', async () => {
    const lost = makeBattle({
      winner: 1,
      version: 2,
      mode: 'highStakes',
      rewards: { balances: { dust: 5 }, trainerExp: 8, creatures: [], story: [], exiled: { id: 'c1', name: 'Testkin' }, summary: [], stirring: [] },
    })
    mockApi({
      ...signedInHandlers,
      'GET battles/active': () => ({ body: { battle: makeBattle({ mode: 'highStakes' }) } }),
      'POST battles/b1/forfeit': () => ({ body: { battle: lost, events: [{ t: 'end', winner: 1 }] } }),
    })
    renderApp('/battle')

    fireEvent.click(await screen.findByTestId('forfeit'))
    fireEvent.click(screen.getByTestId('forfeit-confirm'))
    expect((await screen.findByTestId('exile-notice')).textContent).toContain('Testkin')
  })
})
