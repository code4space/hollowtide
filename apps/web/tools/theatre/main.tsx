// Plays one move for shoot.ts, by the rules of the server
import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import type { BattleEvent, Rehearsal } from '@hollowtide/contracts'
import { speciesNamed } from '../../../api/src/content/species.ts'
import { rehearse } from '../../../api/src/modules/practice/rehearsal.ts'
import '../../src/styles/tokens.css'
import '../../src/styles/base.css'
import '../../src/styles/ui.css'
import { createStore } from '../../src/app/store'
import { Theatre } from '../../src/features/battle/theatre/Theatre'

const query = new URLSearchParams(location.search)
const side = query.get('side') === '1' ? 1 : 0
const boss = query.has('boss')

function withBoss(rehearsal: Rehearsal): Rehearsal {
  const lead = rehearsal.battle.units.find((unit) => unit.side === side)!.id
  const crown = (battle: Rehearsal['battle']) => ({ ...battle, units: battle.units.map((unit) => ({ ...unit, boss: unit.id === lead })) })
  return { ...rehearsal, battle: crown(rehearsal.battle), after: crown(rehearsal.after) }
}
// Somebody falls, to look at how
function falling(rehearsal: Rehearsal): Rehearsal {
  const unit = rehearsal.battle.units.find((one) => one.side === side)!.id
  const events: BattleEvent[] = [{ t: 'faint', unit }]
  const units = rehearsal.battle.units.map((one) => (one.id === unit ? { ...one, hp: 0 } : one))
  return { ...rehearsal, events, after: { ...rehearsal.battle, version: 2, units } }
}

const played = rehearse(speciesNamed(query.get('name') ?? 'Whaleton'), { side, skillId: query.get('skill') ?? undefined })
const rehearsal = [...(boss ? [withBoss] : []), ...(query.has('fall') ? [falling] : [])].reduce((one, change) => change(one), played)

createRoot(document.getElementById('root')!).render(<Provider store={createStore()}><Theatre rehearsal={rehearsal} /></Provider>)
