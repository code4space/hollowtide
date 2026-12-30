import { act, fireEvent, screen } from '@testing-library/react'
import { vi } from 'vitest'
import type { AffinityRank, BondGiftKind, BondStep, CareResult, CompanionView, CreatureView, Feature } from '@hollowtide/contracts'
import { balances, companion, creature, mockApi, player, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { EVERY_FEATURE } from '../guide/features'

type Handlers = typeof signedInHandlers

const gift = (kind: BondGiftKind) => ({ kind, name: `Its ${kind}`, text: `About the ${kind}.` })
const RUNGS: [string, number, BondGiftKind[]][] = [
  ['Wary', 0, []], ['Curious', 20, ['taste', 'talk']], ['Friendly', 60, ['emote', 'idle']], ['Close', 130, ['accessory', 'scene']], ['Devoted', 240, ['greeting', 'voice', 'errand']], ['Soulbound', 400, ['skin', 'scene', 'lore', 'frame']],
]
const ladderAt = (affinity: number): BondStep[] => RUNGS.map(([name, at, kinds], rank) => ({ rank: rank as AffinityRank, name, at, reached: affinity >= at, gifts: kinds.map(gift) }))

export function creatureAt(affinity: number, patch: Partial<CreatureView['bond']> = {}): CreatureView {
  const rank = RUNGS.findLastIndex(([, at]) => affinity >= at) as AffinityRank
  return { ...creature, bond: { ...creature.bond, affinity, rank, rankName: RUNGS[rank]![0], from: RUNGS[rank]![1], next: RUNGS[rank + 1]?.[1] ?? null, ...patch } }
}
export const companionAt = (affinity: number, patch: Partial<CompanionView> = {}): CompanionView => ({ ...companion, creature: creatureAt(affinity), ladder: ladderAt(affinity), ...patch })
export const answerAt = (affinity: number, patch: Partial<CareResult> = {}, changes: Partial<CompanionView> = {}): CareResult => ({
  companion: companionAt(affinity, changes), balances, act: 'pet', outcome: 'liked', text: 'It leans in.', gained: 2, wish: false, learned: [], rankUp: null, ...patch,
})

export const without = (...closed: Feature[]) => ({ ...player, journey: { step: null, open: EVERY_FEATURE.filter((feature) => !closed.includes(feature)) } })
export const playing = (who: typeof player): Handlers => ({ 'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: who } }), 'GET player': () => ({ body: who }) })

export function open(view: CompanionView, handlers: Handlers = {}, path = '/collection/c1?page=bond') {
  const calls = mockApi({ ...signedInHandlers, 'GET roster/c1': () => ({ body: view.creature }), 'GET roster/c1/bond': () => ({ body: view }), ...handlers })
  return { calls, ...renderApp(path) }
}

// Keeps matching requests waiting until released
export function hold(part: string) {
  const answer = globalThis.fetch as unknown as (request: Request) => Promise<Response>
  let release = () => {}
  const gate = new Promise<void>((resolve) => { release = resolve })
  vi.stubGlobal('fetch', async (request: Request) => {
    if (request.url.includes(part)) await gate
    return answer(request)
  })
  return () => act(async () => release())
}

export const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))
export const escape = (id: string) => act(async () => { fireEvent(screen.getByTestId(id), new Event('cancel', { cancelable: true })) })
export const sent = <Call extends { key: string }>(calls: readonly Call[], key: string) => calls.filter((call) => call.key === key)
export const refusal = (code: string, message: string, status = 409) => ({ status, body: { error: { code, message } } })
