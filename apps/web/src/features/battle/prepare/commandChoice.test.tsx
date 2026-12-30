import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CommandsBody } from '@hollowtide/contracts'
import { learner, makeCaptainSheet, mockApi, signedInHandlers } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'

const roster = { 'GET roster': () => ({ body: { creatures: [], total: 0, page: 1, pages: 1 } }) }

async function open(save: (body: CommandsBody) => { status?: number; body: unknown } = ({ commandIds }) => ({ body: makeCaptainSheet(commandIds) })) {
  const calls = mockApi({ ...signedInHandlers, ...roster, 'PUT captain': (body) => save(body as CommandsBody) })
  renderApp('/prepare')
  fireEvent.click(await screen.findByTestId('change-commands'))
  await screen.findByTestId('command-sheet')
  return () => calls.filter(({ key }) => key === 'PUT captain').map(({ body }) => (body as CommandsBody).commandIds)
}
const tap = (testId: string) => fireEvent.click(screen.getByTestId(testId))
const pressed = (id: string) => screen.getByTestId(`choice-${id}`).getAttribute('aria-pressed')

describe('commands before a battle', () => {
  it('leaves one and saves at once', async () => {
    const saved = await open()
    tap('choice-mend')
    expect(pressed('mend')).toBe('false')
    await screen.findByText('Saved.')
    expect(saved()).toEqual([['press', 'brace', 'gap']])
    expect(screen.getByText('Free place')).toBeTruthy()
  })

  it('asks who makes room when all places are taken', async () => {
    const saved = await open()
    tap('choice-toll')
    expect(screen.getByText('Sound the Bell', { selector: '.command-note b' })).toBeTruthy()
    expect(saved()).toEqual([])
    tap('place-2')
    await waitFor(() => expect(saved()).toEqual([['press', 'mend', 'gap', 'toll']]))
  })

  it('keeps the last one and sends quick taps in order', async () => {
    const saved = await open()
    for (const id of ['press', 'brace', 'mend', 'gap']) tap(`choice-${id}`)
    expect(screen.getByText('A captain needs at least one.')).toBeTruthy()
    await waitFor(() => expect(saved().at(-1)).toEqual(['gap']))
    expect(pressed('gap')).toBe('true')
  })

  it('says who teaches the missing one', async () => {
    const saved = await open()
    const card = screen.getByTestId('choice-notYet')
    expect(within(card).getByText('Finish Lanternmire and its Warden teaches you.')).toBeTruthy()
    fireEvent.click(card)
    expect(saved()).toEqual([])
  })

  it('goes back to what the server knows after an error', async () => {
    await open(() => ({ status: 500, body: { error: { code: 'x', message: 'The ink ran out' } } }))
    tap('choice-mend')
    await screen.findByRole('alert')
    expect(pressed('mend')).toBe('true')
  })

  it('stays away until the feature opens', async () => {
    const early = learner(['arena', 'adventure'])
    mockApi({ ...signedInHandlers, ...roster, 'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: early } }), 'GET player': () => ({ body: early }) })
    renderApp('/prepare')
    await screen.findByTestId('start-battle')
    expect(screen.queryByTestId('command-choice')).toBeNull()
  })
})
