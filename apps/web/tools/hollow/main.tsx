import './clock'
import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { createRoot } from 'react-dom/client'
import type { PlaceId } from '@hollowtide/contracts'
import '../../src/styles/tokens.css'
import '../../src/styles/base.css'
import '../../src/styles/ui.css'
import { Stage } from './Stage'
import { Troupe } from './Troupe'

declare global { interface Window { troupe: Troupe } }

const place = (new URLSearchParams(location.search).get('place') ?? 'glade') as PlaceId
window.troupe = new Troupe(place)
createRoot(document.getElementById('root')!).render(<Stage troupe={window.troupe} place={place} />)
