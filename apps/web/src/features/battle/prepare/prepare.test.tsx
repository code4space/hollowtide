import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { creature } from '../../../test/fixtures'
import { mockCrew } from '../../../test/crew'
import { renderApp } from '../../../test/renderApp'

it('never lets a promised Familiar be the wager', async () => {
  const pact = { ...creature, id: 'b', species: { ...creature.species, id: 2, name: 'Pact', source: 'mission' as const } }
  mockCrew(['a', 'b'], { 'GET roster/b': () => ({ body: pact }) })
  renderApp('/prepare')
  fireEvent.click(await screen.findByRole('radio', { name: /High Stakes/ }))
  expect((await screen.findByTestId('promised-b')).textContent).toContain('never a wager')
  expect(screen.getByTestId('wager-a')).toBeTruthy()
  expect(screen.queryByTestId('wager-b')).toBeNull()
})

it('keeps the team when the stakes change, and waits for a wager', async () => {
  mockCrew(['a', 'c'])
  renderApp('/prepare')
  const start = () => screen.getByTestId('start-battle') as HTMLButtonElement
  await screen.findByRole('button', { name: /^Ash, place 1 in/ })
  await waitFor(() => expect(start().disabled).toBe(false))
  fireEvent.click(screen.getByRole('radio', { name: /High Stakes/ }))
  await waitFor(() => expect(start().disabled).toBe(true))
  expect(screen.getByRole('button', { name: /^Cob, place 2 in/ })).toBeTruthy()
  fireEvent.click(screen.getByTestId('wager-a'))
  await waitFor(() => expect(start().disabled).toBe(false))
})

it('says whether the team is saved, and saves it only when it is not', async () => {
  const { calls } = mockCrew(['a', 'c'])
  renderApp('/prepare')
  const save = await screen.findByTestId('save-team')
  expect(save.textContent).toBe('Saved')
  fireEvent.click(save)
  fireEvent.click(await screen.findByRole('button', { name: /^Dell, level/ }))
  await waitFor(() => expect(save.textContent).toBe('Save team'))
  fireEvent.click(save)
  await waitFor(() => expect(calls.filter(({ key }) => key === 'PUT player/loadout').map(({ body }) => body)).toEqual([{ creatureIds: ['a', 'c', 'd'] }]))
})
