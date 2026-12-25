import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router-dom'
import { App } from '../app/App'
import { routes } from '../app/router'
import { createStore } from '../app/store'
import { settingsChanged } from '../features/settings/settingsSlice'

export function renderApp(path: string) {
  const store = createStore()
  store.dispatch(settingsChanged({ battleSpeed: 'skip' }))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<App store={store} router={router} />)
  return { store, router }
}
