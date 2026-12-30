import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter } from 'react-router-dom'
import { App } from '../../src/app/App'
import { routes } from '../../src/app/router'
import { createStore } from '../../src/app/store'
import '../../src/styles/tokens.css'
import '../../src/styles/base.css'
import '../../src/styles/ui.css'
import { serve } from './server'

// The page of one Familiar in any state of growing, without a server
// ?state=<name in scenes.ts>&path=/collection/c1?page=abilities
const query = new URLSearchParams(location.search)
serve(query.get('state') ?? 'young')
const router = createMemoryRouter(routes, { initialEntries: [query.get('path') ?? '/collection/c1?page=abilities'] })
createRoot(document.getElementById('root')!).render(<App store={createStore()} router={router} />)
