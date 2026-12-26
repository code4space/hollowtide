// A whole fight with a Sleeper, by the rules of the server, without a server
// ?id=harrowhull&depth=1&phase=2&team=Buccanotter,Cairnlet,Dewmote&seed=5&level=30&tell=anchorDrop
// &lying finds it Broken, one hit before its next phase. &open lets the entrance play. In the page: deep.act(action), deep.smart(), deep.until(move),
// After the end comes the result, with everything a first win brings. &dream=buccanotter stands in for a Familiar without pictures
// &noshare gives a defeat one reason without a share
// deep.next('phase') plays the next action with such an event or move. 'lost' lets the team go down, best with a low level
import { useCallback, useEffect, useState } from 'react'
import type { BattleAction, BattleRewards, BattleView, CreatureView, Depth, SleeperId, TwistId } from '@hollowtide/contracts'
import { getSleeper } from '../../../api/src/content/sleepers.ts'
import { speciesNamed } from '../../../api/src/content/species.ts'
import { giftsOf } from '../../../api/src/content/talents.ts'
import { applyAction } from '../../../api/src/engine/battle.ts'
import { Arena } from '../../src/features/battle/Arena'
import { ResultView } from '../../src/features/battle/result/ResultView'
import { useBattleMusic } from '../../src/features/battle/useBattleMusic'
import { usePlayback } from '../../src/features/battle/usePlayback'
import { CREW, dive, lyingAtGate, mended, momentOf, smartFor, toPhase, toTell, twoDown, viewOf, type Fight } from './fight'

const query = new URLSearchParams(location.search)
const id = (query.get('id') ?? 'harrowhull') as SleeperId
const depth = Number(query.get('depth') ?? 1) as Depth
const twist = query.get('twist') as TwistId | null
const level = query.has('level') ? Number(query.get('level')) : undefined

const start = () => dive({ id, depth, twist, level, team: query.get('team')?.split(',') ?? CREW, seed: Number(query.get('seed') ?? 5) })
// Straight to a phase, or to the moment a blow is raised
function opened() {
  const { state } = start()
  const phase = Number(query.get('phase') ?? 1)
  const there = phase > 1 ? toPhase(state, phase) : state
  const tell = query.get('tell')
  const ready = mended(tell ? toTell(there, tell) : there)
  const met = query.has('lying') ? lyingAtGate(ready) : ready
  return query.has('fallen') ? twoDown(met) : met
}
const smart = smartFor(start().state)

// What a first win or a defeat may bring, only to look at
function told({ winner, sleeper }: Fight): BattleRewards {
  const def = getSleeper(id)
  const won = winner === 0
  const [worst] = Object.entries(sleeper!.toll).sort(([, a], [, b]) => b - a)
  const all = Object.values(sleeper!.toll).reduce((sum, amount) => sum + amount, 0)
  const learned = def.notes.slice(0, won ? 1 : 2).map(({ text }) => text)
  return {
    balances: won ? def.depths[depth].reward : {}, trainerExp: 0, creatures: [], exiled: null, story: won ? def.after : [], summary: [], stirring: [],
    deep: {
      sleeperId: id, depth, first: won, learned, feats: won ? [def.feats[0]!.name] : [], title: won ? def.depths[depth].name : null, flag: won ? { id, name: def.flag, gilded: false } : null,
      familiar: won ? ({ id: 'dream', gist: giftsOf(speciesNamed(def.familiar)).gist, species: { ...speciesNamed(def.familiar), sprite: query.get('dream') ?? def.familiar.toLowerCase() } } as unknown as CreatureView) : null,
      advice: won || !worst ? null : { name: def.moves[worst[0]]!.skill.name, share: query.has('noshare') ? null : Math.round((100 * worst[1]) / all), text: def.moves[worst[0]]!.answer },
    },
  }
}
const over = (view: BattleView, state: Fight): BattleView => ({ ...view, rewards: told(state) })

const first = opened()
const opening = query.has('open') ? start() : null

declare global { interface Window { deep: { act: (action: BattleAction) => void; smart: () => void; state: () => Fight; playing: () => boolean; until: (move: string) => void; next: (kind: string) => void } } }

export function Deep() {
  const [state, setState] = useState(opening?.state ?? first)
  const [version, setVersion] = useState(1)
  const { shown, frame, sheets, playing, log, play, reset, skipAhead } = usePlayback('1x')
  useBattleMusic(shown, frame)
  useEffect(() => {
    if (!opening) return reset(viewOf(first, 1))
    play(viewOf(opening.opening, 0), { battle: viewOf(opening.state, 1), events: opening.events, opening: viewOf(opening.opening, 0) })
  }, [play, reset])
  const run = useCallback((from: Fight, action: BattleAction) => {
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
      until: (move) => { const there = toTell(state, move); setState(there); setVersion(version + 1); reset(viewOf(there, version + 1)) },
    }
  }, [act, run, state, playing, version, reset])
  if (!shown) return null
  if (!playing && state.winner !== null) return <ResultView battle={over(shown, state)} />
  return <Arena battle={shown} frame={frame} sheets={sheets} log={log} busy={playing} playing={playing} act={act} forfeit={() => undefined} skipAhead={skipAhead} />
}
