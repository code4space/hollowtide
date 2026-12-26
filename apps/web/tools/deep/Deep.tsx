// A whole fight with a Sleeper, by the rules of the server, without a server
// ?id=harrowhull&depth=1&phase=2&team=Buccanotter,Cairnlet,Dewmote&seed=5&level=30&tell=anchorDrop
// &open lets the entrance play. In the page: deep.act(action), deep.smart(), deep.until(move),
// After the end comes the result, with everything a first win brings. &dream=buccanotter stands in for a Familiar without pictures
// deep.next('phase') plays the next action with such an event or move. 'lost' lets the team go down, best with a low level
import { useCallback, useEffect, useState } from 'react'
import type { BattleAction, BattleRewards, BattleView, CreatureView, Depth, SleeperId, TwistId } from '@hollowtide/contracts'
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
import { Arena } from '../../src/features/battle/Arena'
import { ResultView } from '../../src/features/battle/result/ResultView'
import { useBattleMusic } from '../../src/features/battle/useBattleMusic'
import { usePlayback } from '../../src/features/battle/usePlayback'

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
type Way = (state: BattleState) => BattleAction
const idle: Way = () => ({ type: 'defend' })
// The state just before the first action that brings such an event
function before(state: BattleState, kind: string, way: Way) {
  let now = state
  for (let i = 0; i < 400 && now.winner === null; i++) {
    const ready = kind === 'lost' ? now : mended(now)
    const { state: after, events } = applyAction(ready, 0, way(ready))
    if (events.some((event) => event.t === kind || (event.t === 'move' && event.id === kind) || (kind === 'lost' && event.t === 'end'))) return { ready, action: way(ready) }
    now = after
  }
  return null
}
// Some moves only come through if nobody stops them
const momentOf = (state: BattleState, kind: string) => (kind === 'lost' ? null : before(state, kind, smart)) ?? before(state, kind, idle)
const viewOf = (state: BattleState, version: number) => battleView(state, 0, { id: 'deep', mode: 'deep', version, rewards: null, islandId: null })

// What a first win or a defeat may bring, only to look at
function told({ winner, sleeper }: BattleState): BattleRewards {
  const def = getSleeper(id)
  const won = winner === 0
  const [worst] = Object.entries(sleeper!.toll).sort(([, a], [, b]) => b - a)
  const all = Object.values(sleeper!.toll).reduce((sum, amount) => sum + amount, 0)
  const learned = def.notes.slice(0, won ? 1 : 2).map(({ text }) => text)
  return {
    balances: won ? def.depths[depth].reward : {}, trainerExp: 0, creatures: [], exiled: null, story: won ? def.after : [], summary: [], stirring: [],
    deep: {
      sleeperId: id, depth, first: won, learned, feats: won ? [def.feats[0]!.name] : [], title: won ? def.depths[depth].name : null, flag: won ? { id, name: def.flag, gilded: false } : null,
      familiar: won ? ({ id: 'dream', species: { ...speciesNamed(def.familiar), sprite: query.get('dream') ?? def.familiar.toLowerCase() } } as unknown as CreatureView) : null,
      advice: won || !worst ? null : { name: def.moves[worst[0]]!.skill.name, share: Math.round((100 * worst[1]) / all), text: def.moves[worst[0]]!.answer },
    },
  }
}
const over = (view: BattleView, state: BattleState): BattleView => ({ ...view, rewards: told(state) })

const first = opened()
const opening = query.has('open') ? start() : null

declare global { interface Window { deep: { act: (action: BattleAction) => void; smart: () => void; state: () => BattleState; playing: () => boolean; until: (move: string) => void; next: (kind: string) => void } } }

export function Deep() {
  const [state, setState] = useState(opening?.state ?? first)
  const [version, setVersion] = useState(1)
  const { shown, frame, sheets, playing, log, play, reset, skipAhead } = usePlayback('1x')
  useBattleMusic(shown)
  useEffect(() => {
    if (!opening) return reset(viewOf(first, 1))
    play(viewOf(opening.opening, 0), { battle: viewOf(opening.state, 1), events: opening.events, opening: viewOf(opening.opening, 0) })
  }, [play, reset])
  const run = useCallback((from: BattleState, action: BattleAction) => {
    const { state: after, events } = applyAction(from, 0, action)
    play(viewOf(from, version), { battle: viewOf(after, version + 1), events })
    setState(after)
    setVersion(version + 1)
  }, [version, play])
  const act = useCallback((action: BattleAction) => run(state, action), [run, state])
  useEffect(() => {
    window.deep = {
      act, smart: () => act(smart(state)), state: () => state, playing: () => playing,
      next: (kind) => { const there = momentOf(state, kind); if (there) run(there.ready, there.action) },
      until: (move) => { const there = mended(skipTo(state, ({ units }) => units.some((unit) => unit.tell?.move === move))); setState(there); setVersion(version + 1); reset(viewOf(there, version + 1)) },
    }
  }, [act, run, state, playing, version, reset])
  if (!shown) return null
  if (!playing && state.winner !== null) return <ResultView battle={over(shown, state)} />
  return <Arena battle={shown} frame={frame} sheets={sheets} log={log} busy={playing} playing={playing} act={act} forfeit={() => undefined} skipAhead={skipAhead} />
}
