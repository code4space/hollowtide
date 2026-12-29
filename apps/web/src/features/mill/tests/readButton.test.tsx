import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createStore } from '../../../app/store'
import { ReadButton } from '../read/ReadButton'
import { makeMill, mockMill, pupil } from './millView'

const show = (creature = pupil) => render(<Provider store={createStore()}><ReadButton creature={creature} /></Provider>)

describe('the way to the shelf', () => {
  beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null) })

  it('opens the shelf for one, without asking who', async () => {
    mockMill(() => makeMill({ owned: { notes: 2, log: 1 } }))
    show()
    const button = await screen.findByTestId('read-to-it')
    expect(button.textContent).toContain('(3)')
    fireEvent.click(button)
    expect(await screen.findByRole('dialog', { name: 'Read to Threadle' })).toBeTruthy()
    expect(await screen.findByTestId('mill-preview')).toBeTruthy()
    expect(screen.queryByTestId('mill-picker')).toBeNull()
  })

  it('is gone without books, and waits while somebody is away', async () => {
    const calls = mockMill(() => makeMill())
    const { unmount } = show()
    await waitFor(() => expect(calls.some(({ key }) => key === 'GET mill')).toBe(true))
    expect(screen.queryByTestId('read-to-it')).toBeNull()
    unmount()
    mockMill(() => makeMill({ owned: { notes: 1 } }))
    show({ ...pupil, awayUntil: '2030-01-01T00:00:00.000Z' })
    expect(await screen.findByTestId('read-to-it')).toHaveProperty('disabled', true)
  })
})
