import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Swell } from './Swell'

const Shell = () => <><Outlet /><Swell /></>
// jsdom only knows the old name of the event
const passes = () => fireEvent(screen.getByTestId('swell'), new Event('webkitAnimationEnd', { bubbles: true }))
const page = (name: string) => <button type="button">{name}</button>

function sail(from: string) {
  const router = createMemoryRouter([{ element: <Shell />, children: [
    { path: '/', element: page('Harbour') }, { path: '/journal', element: page('Journal') }, { path: '/collection/:id', element: page('Friend') },
  ] }], { initialEntries: [from] })
  render(<RouterProvider router={router} />)
  return (to: string) => act(() => router.navigate(to))
}

describe('the swell between two pages', () => {
  afterEach(() => { delete document.documentElement.dataset.motion })

  it('comes from the right, goes back to the left, and leaves nothing behind', async () => {
    const goTo = sail('/')
    expect(screen.queryByTestId('swell')).toBeNull()
    await goTo('/journal')
    expect(screen.getByTestId('swell').dataset.way).toBe('on')
    await goTo('/')
    expect(screen.getByTestId('swell').dataset.way).toBe('back')
    passes()
    expect(screen.queryByTestId('swell')).toBeNull()
  })

  it('leaves the focus alone and is not read out', async () => {
    const goTo = sail('/')
    await goTo('/journal')
    screen.getByRole('button', { name: 'Journal' }).focus()
    passes()
    expect(document.activeElement?.textContent).toBe('Journal')
    await goTo('/')
    expect(screen.getByTestId('swell').getAttribute('aria-hidden')).toBe('true')
  })

  it('stays away between two friends, and from anybody who wants it calm', async () => {
    const goTo = sail('/collection/a')
    await goTo('/collection/b')
    expect(screen.queryByTestId('swell')).toBeNull()
    document.documentElement.dataset.motion = 'reduced'
    await goTo('/')
    expect(screen.queryByTestId('swell')).toBeNull()
  })
})
