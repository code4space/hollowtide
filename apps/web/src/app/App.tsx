import { Provider } from 'react-redux'
import { RouterProvider, type RouterProviderProps } from 'react-router-dom'
import { SettingsEffects } from './SettingsEffects'
import type { AppStore } from './store'

export function App({ store, router }: { store: AppStore; router: RouterProviderProps['router'] }) {
  return (
    <Provider store={store}>
      <SettingsEffects />
      <RouterProvider router={router} />
    </Provider>
  )
}
