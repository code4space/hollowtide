import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStore } from '../app/store'
import { mockApi, signedInHandlers } from '../test/fixtures'
import type { LiveEvent } from '@hollowtide/contracts'
import { connectLive, openLine } from './live'
import { signedIn } from './session'

function fakeServer() {
  const lines: ReadableStreamDefaultController<Uint8Array>[] = []
  const connect = vi.fn(async (signal: AbortSignal) => new Response(new ReadableStream<Uint8Array>({
    start(line) {
      lines.push(line)
      signal.addEventListener('abort', () => line.error(new Error('Aborted')))
    },
  })))
  const say = (text: string) => lines.at(-1)!.enqueue(new TextEncoder().encode(text))
  return { connect, say, hangUp: () => lines.at(-1)!.close() }
}

let server: ReturnType<typeof fakeServer>
let heard: LiveEvent[]
let status: string[]
let close: () => void
const settle = () => vi.advanceTimersByTimeAsync(0)

beforeEach(async () => {
  vi.useFakeTimers()
  server = fakeServer()
  heard = []
  status = []
  close = openLine({ connect: server.connect, onEvent: (event) => heard.push(event), onStatus: (next) => status.push(next) })
  await settle()
})
afterEach(() => {
  close()
  vi.useRealTimers()
})

describe('the live line', () => {
  it('puts messages together that arrive in pieces', async () => {
    server.say('data: {"t":"rea')
    await settle()
    expect(heard).toEqual([])
    server.say('dy"}\n\n:\n\ndata: {"t":"changed","what":"lobby"}\n\n')
    await settle()
    expect(heard).toEqual([{ t: 'ready' }, { t: 'changed', what: 'lobby' }])
    expect(status).toEqual(['open'])
  })

  it('connects again after a lost line, slower each time it fails', async () => {
    server.say('data: {"t":"ready"}\n\n')
    await settle()
    server.hangUp()
    await vi.advanceTimersByTimeAsync(499)
    expect(server.connect).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(server.connect).toHaveBeenCalledTimes(2)
    server.hangUp()
    await vi.advanceTimersByTimeAsync(999)
    expect(server.connect).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(server.connect).toHaveBeenCalledTimes(3)
    expect(status).toEqual(['open', 'connecting', 'connecting'])
  })

  it('gives up on a line that fell silent, but not on a quiet one', async () => {
    for (let i = 0; i < 6; i++) {
      server.say(':\n\n')
      await vi.advanceTimersByTimeAsync(10_000)
    }
    expect(server.connect).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(16_000)
    expect(server.connect).toHaveBeenCalledTimes(2)
  })

  it('stays closed when another tab took over, or when told to', async () => {
    server.say('data: {"t":"replaced"}\n\n')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(status).toEqual(['replaced'])
    expect(server.connect).toHaveBeenCalledTimes(1)

    const other = fakeServer()
    openLine({ connect: other.connect, onEvent: () => {}, onStatus: () => {} })()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(other.connect).toHaveBeenCalledTimes(1)
  })
})

it('renews an expired session before the next try', async () => {
  const store = createStore()
  store.dispatch(signedIn('old'))
  const calls = mockApi({ ...signedInHandlers, 'GET live': () => ({ status: 401 }) })
  const response = await store.dispatch(connectLive(new AbortController().signal))
  expect(response.status).toBe(401)
  expect(calls[0]!.headers.get('Authorization')).toBe('Bearer old')
  expect(store.getState().session.accessToken).toBe('token-1')
})
