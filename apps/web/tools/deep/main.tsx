// A whole fight with a Sleeper, by the rules of the server, without a server
// ?id=harrowhull&depth=1&phase=2&team=Buccanotter,Cairnlet,Dewmote&seed=5&level=30&tell=anchorDrop
// &open lets the entrance play. In the page: deep.act(action), deep.smart(), deep.until(move)
import '@fontsource/jersey-25/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import type { BattleAction, Depth, SleeperId, TwistId } from '@hollowtide/contracts'
import { insightful } from '../../../api/scripts/insight.ts'
import { FIRST_COMMANDS } from '../../../api/src/content/captain.ts'
import { getSleeper } from '../../../api/src/content/sleepers.ts'
import { speciesNamed } from '../../../api/src/content/species.ts'
import { applyAction, createBattle } from '../../../api/src/engine/battle.ts'
import { buildSleeper } from '../../../api/src/engine/enemies.ts'
import { unitSetup } from '../../../api/src/engine/setup.ts'
import { creatureStats } from '../../../api/src/engine/stats.ts'
import type { BattleState } from '../../../api/src/engine/types.ts'
import { battleView } from '../../../api/src/engine/view.ts'
import { createStore } from '../../src/app/store'
import { Arena } from '../../src/features/battle/Arena'
import { useBattleMusic } from '../../src/features/battle/useBattleMusic'
import { usePlayback } from '../../src/features/battle/usePlayback'
import { settingsChanged } from '../../src/features/settings/settingsSlice'
import '../../src/styles/tokens.css'
import '../../src/styles/base.css'
import '../../src/styles/ui.css'

const query = new URLSearchParams(location.search)
const id = (query.get('id') ?? 'harrowhull') as SleeperId
const depth = Number(query.get('depth') ?? 1) as Depth
const twist = query.get('twist') as TwistId | null
const level = Number(query.get('level') ?? getSleeper(id).depths[depth].level)
const names = (query.get('team') ?? 'Buccanotter,Cairnlet,Dewmote').split(',')
const smart = insightful(id)

const start = () => createBattle({
  seed: Number(query.get('seed') ?? 5), ai: [null, 'boss'], sleeper: { id, depth, twist }, commands: [FIRST_COMMANDS, null],
  teams: [names.map((name) => { const species = speciesNamed(name); return unitSetup(species, level, creatureStats(species, level, 3, 'even'), 1) }), buildSleeper({ id, depth, twist })],
})

const mended = (state: BattleState) => { const next = structuredClone(state); for (const unit of next.units) if (unit.side === 0 && unit.hp > 0) unit.hp = unit.maxHp; return next }
const next = (state: BattleState) => applyAction(mended(state), 0, smart(state)).state
function skipTo(state: BattleState, met: (state: BattleState) => boolean) {
  let now = state
  for (let i = 0; i < 400 && now.winner === null && !met(now); i++) now = next(now)
  return now
}
// Straight to a phase, or to the moment a blow is raised
function opened() {
  const { state } = start()
  const phase = Number(query.get('phase') ?? 1)
  const there = phase > 1 ? skipTo(state, ({ sleeper }) => sleeper!.phase >= phase) : state
  const tell = query.get('tell')
  return mended(tell ? skipTo(there, ({ units }) => units.some((unit) => unit.tell?.move === tell)) : there)
}
const viewOf = (state: BattleState, version: number) => battleView(state, 0, { id: 'deep', mode: 'deep', version, rewards: null, islandId: null })

const first = opened()
const before = query.has('open') ? start() : null

declare global { interface Window { deep: { act: (action: BattleAction) => void; smart: () => void; state: () => BattleState; playing: () => boolean; until: (move: string) => void } } }

function Deep() {
  const [state, setState] = useState(before?.state ?? first)
  const [version, setVersion] = useState(1)
  const { shown, frame, sheets, playing, log, play, reset, skipAhead } = usePlayback('1x')
  useBattleMusic(shown)
  useEffect(() => {
    if (!before) return reset(viewOf(first, 1))
    play(viewOf(before.opening, 0), { battle: viewOf(before.state, 1), events: before.events, opening: viewOf(before.opening, 0) })
  }, [play, reset])
  const act = useCallback((action: BattleAction) => {
    const { state: after, events } = applyAction(state, 0, action)
    play(viewOf(state, version), { battle: viewOf(after, version + 1), events })
    setState(after)
    setVersion(version + 1)
  }, [state, version, play])
  useEffect(() => {
    window.deep = {
      act, smart: () => act(smart(state)), state: () => state, playing: () => playing,
      until: (move) => { const there = mended(skipTo(state, ({ units }) => units.some((unit) => unit.tell?.move === move))); setState(there); setVersion(version + 1); reset(viewOf(there, version + 1)) },
    }
  }, [act, state, playing, version, reset])
  if (!shown) return null
  return <Arena battle={shown} frame={frame} sheets={sheets} log={log} busy={playing} playing={playing} act={act} forfeit={() => undefined} skipAhead={skipAhead} />
}

const store = createStore()
store.dispatch(settingsChanged({ battleSpeed: '1x' }))
createRoot(document.getElementById('root')!).render(<Provider store={store}><MemoryRouter><Deep /></MemoryRouter></Provider>)
