import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { createStore } from '../../src/app/store'
import { settingsChanged } from '../../src/features/settings/settingsSlice'
import '../../src/styles/tokens.css'
import '../../src/styles/base.css'
import '../../src/styles/ui.css'
import { Deep } from './Deep'

const store = createStore()
store.dispatch(settingsChanged({ battleSpeed: '1x' }))
createRoot(document.getElementById('root')!).render(<Provider store={store}><MemoryRouter><Deep /></MemoryRouter></Provider>)
