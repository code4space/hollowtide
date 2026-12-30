import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { BattleView } from '@hollowtide/contracts'
import { makeBattle, makeCaptain, makeUnit, mockApi, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

function press(key: string) {
  const target = document.activeElement ?? document.body
  const unused = fireEvent.keyDown(target, { key })
  if (key === 'Enter' && unused && target instanceof HTMLButtonElement) fireEvent.click(target)
}
// Browsers say how often a finger came down
function tap(testId: string) {
  const button = screen.getByTestId(testId)
  fireEvent.pointerDown(button, { pointerType: 'touch' })
  fireEvent.pointerUp(button, { pointerType: 'touch' })
  fireEvent.click(button, { detail: 1 })
}
const click = (testId: string) => fireEvent.click(screen.getByTestId(testId))

const wide = () => vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.startsWith('(min-width'), addEventListener: () => {}, removeEventListener: () => {} }))

async function enter(patch: Partial<BattleView> = {}) {
  const battle = makeBattle({ captain: makeCaptain(['press', 'mend', 'toll', 'notYet']), ...patch })
  const calls = mockApi({
    ...signedInHandlers,
    'GET battles/active': () => ({ body: { battle } }),
    'POST battles/b1/actions': () => ({ body: { battle: { ...battle, version: 2, captain: { ...battle.captain!, resolve: 1, spoken: true } }, events: [] } }),
  })
  renderApp('/battle')
  await screen.findByTestId('command-attack')
  await act(async () => {})
  return () => (calls.find((call) => call.key === 'POST battles/b1/actions')?.body as { action: unknown } | undefined)?.action
}
const team = (...fallen: string[]) => [
  makeUnit('hero', 0), makeUnit('pal', 0, { hp: fallen.includes('pal') ? 0 : 40 }), makeUnit('late', 0, { hp: fallen.includes('late') ? 0 : 90 }), makeUnit('foe', 1), makeUnit('tank', 1),
]
const focusedId = () => document.activeElement?.getAttribute('data-testid')

describe('captain on a phone', () => {
  it('opens the commands by touch, arms one and gives it on the second tap', async () => {
    const sent = await enter()
    expect(screen.queryByTestId('captain-board')).toBeNull()
    tap('captain-button')
    expect(screen.getByTestId('captain-board')).toBeTruthy()
    expect(screen.queryByTestId('command-attack')).toBeNull()
    tap('command-press')
    expect(sent()).toBeUndefined()
    tap('command-press')
    await waitFor(() => expect(sent()).toEqual({ type: 'command', commandId: 'press' }))
    // The turn goes on with the same Familiar
    expect(await screen.findByTestId('command-attack')).toBeTruthy()
  })

  it('steps back to the cards without opening the menu', async () => {
    await enter()
    tap('captain-button')
    click('command-back')
    expect(screen.getByTestId('command-attack')).toBeTruthy()
    tap('captain-button')
    press('Escape')
    expect(focusedId()).toBe('captain-button')
    expect(screen.queryByTestId('battle-menu-sheet')).toBeNull()
  })

  it('aims at a teammate like a skill', async () => {
    const sent = await enter({ units: team() })
    tap('captain-button')
    tap('command-mend')
    expect(focusedId()).toBe('command-target-pal')
    expect(screen.queryByTestId('command-target-foe')).toBeNull()
    click('command-target-late')
    await waitFor(() => expect(sent()).toEqual({ type: 'command', commandId: 'mend', target: 'late' }))
  })

  it('has no place for a captain before the feature opens', async () => {
    await enter({ captain: null })
    press('c')
    press('6')
    expect(screen.queryByTestId('captain-button')).toBeNull()
    expect(screen.getByTestId('command-attack')).toBeTruthy()
  })
})

describe('captain by keyboard', () => {
  it('enters and leaves with C, and walks with the arrows', async () => {
    await enter()
    press('c')
    expect(focusedId()).toBe('command-press')
    press('ArrowRight')
    expect(focusedId()).toBe('command-mend')
    press('c')
    expect(focusedId()).toBe('captain-button')
  })

  it('aims at a foe with 8 and gives it with Enter', async () => {
    const sent = await enter()
    press('8')
    expect(focusedId()).toBe('command-target-foe')
    press('ArrowRight')
    expect(focusedId()).toBe('command-target-tank')
    press('Enter')
    await waitFor(() => expect(sent()).toEqual({ type: 'command', commandId: 'toll', target: 'tank' }))
  })

  it('raises the only one who fell without asking whom', async () => {
    const sent = await enter({ units: team('late') })
    press('9')
    expect(screen.queryByRole('group', { name: 'Who stands up again?' })).toBeNull()
    press('Enter')
    await waitFor(() => expect(sent()).toEqual({ type: 'command', commandId: 'notYet', target: 'late' }))
  })

  it('shows faces when two have fallen', async () => {
    const sent = await enter({ units: team('pal', 'late') })
    press('9')
    const faces = within(screen.getByRole('group', { name: 'Who stands up again?' })).getAllByRole('button')
    expect(faces.map((face) => face.getAttribute('aria-label'))).toEqual(['Target pal', 'Target late'])
    expect(focusedId()).toBe('command-target-pal')
    press('ArrowRight')
    press('Enter')
    await waitFor(() => expect(sent()).toEqual({ type: 'command', commandId: 'notYet', target: 'late' }))
  })

  it('says why a command has to wait and sends nothing', async () => {
    const captain = makeCaptain(['press', 'mend'], { resolve: 1 })
    captain.commands.forEach((command) => { command.blocked = 'Needs 2 Resolve' })
    const sent = await enter({ captain })
    press('6')
    press('6')
    expect(screen.getByText(/^Needs 2 Resolve\. /)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Press the Attack, Needs 2 Resolve' }).getAttribute('aria-disabled')).toBe('true')
    expect(sent()).toBeUndefined()
  })

  it('lists the commands among the keys', async () => {
    await enter()
    press('?')
    const keys = await screen.findByRole('dialog')
    expect(keys.textContent).toContain('Your commands')
    expect(keys.textContent).toContain('Command: Sound the Bell')
  })
})

describe('captain beside the cards', () => {
  it('stands there all the time and gives with one click', async () => {
    wide()
    const sent = await enter()
    expect(screen.getByTestId('captain-board')).toBeTruthy()
    expect(screen.queryByTestId('captain-button')).toBeNull()
    expect(screen.getByRole('meter', { name: 'Resolve' }).getAttribute('aria-valuenow')).toBe('5')
    click('command-press')
    await waitFor(() => expect(sent()).toEqual({ type: 'command', commandId: 'press' }))
    await screen.findByText('Spoken this round')
  })

  it('blinks the lamps the chosen command would take', async () => {
    wide()
    await enter()
    press('9')
    const spent = () => screen.getByRole('meter', { name: 'Resolve' }).querySelectorAll('[data-spend]').length
    expect(spent()).toBe(4)
    press('8')
    expect(spent()).toBe(2)
    press('1')
    expect(spent()).toBe(0)
  })
})

describe('the rest of the field', () => {
  it('shows a rival captain only where there is one', async () => {
    await enter({ rivalResolve: 3 })
    expect(screen.getByRole('meter', { name: 'Their Resolve' }).getAttribute('aria-valuenow')).toBe('3')
  })

  it('counts the helpers of each side', async () => {
    const helper = { name: 'Swarm', description: 'Stings a foe every round.', owner: 'hero' }
    await enter({ summons: [{ ...helper, id: 's1', kind: 'swarm', side: 0, rounds: 2 }, { ...helper, id: 's2', kind: 'shade', name: 'Shade', side: 1, owner: 'foe', rounds: 1 }] })
    expect(within(screen.getByRole('list', { name: 'Your helpers' })).getByRole('button', { name: 'Swarm, 2 rounds left' })).toBeTruthy()
    expect(within(screen.getByRole('list', { name: 'Their helpers' })).getByRole('button', { name: 'Shade, last round' })).toBeTruthy()
    expect(screen.getByText(/Called by hero, 2 rounds left/)).toBeTruthy()
  })

  it('reads the facts of a foe', async () => {
    await enter()
    press('e')
    press('i')
    const sheet = await screen.findByTestId('sight-sheet')
    expect(within(sheet).getByRole('list', { name: 'What Ember does' }).textContent).toBe('100% damage')
    expect(within(sheet).getByRole('list', { name: 'What Nova does' }).textContent).toBe('240% damage')
  })
})
