import { expect, it, vi } from 'vitest'
import { createStore } from '../app/store'
import { api } from './endpoints'

const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })

it('keeps the new expedition when an older answer arrives late', async () => {
  let answerLate: (response: Response) => void = () => {}
  vi.stubGlobal('fetch', vi.fn((request: Request) => request.method === 'GET'
    ? new Promise<Response>((resolve) => { answerLate = resolve })
    : Promise.resolve(reply({ adventure: { islands: [], expedition: { id: 'new' } }, result: null, battle: null }))))
  const store = createStore()
  const expedition = () => api.endpoints.getAdventure.select()(store.getState()).data?.expedition

  const older = store.dispatch(api.endpoints.getAdventure.initiate())
  await store.dispatch(api.endpoints.startExpedition.initiate({ islandId: 'drybell', campId: null, creatureIds: ['one'] }))
  await vi.waitFor(() => expect(expedition()).toEqual({ id: 'new' }))
  answerLate(reply({ islands: [], expedition: null }))
  await older

  await vi.waitFor(() => expect(expedition()).toEqual({ id: 'new' }))
})
