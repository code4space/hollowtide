import type { AppDispatch, RootState } from '../app/store'
import type { LiveEvent } from '@hollowtide/contracts'
import { api } from './endpoints'

export type LineStatus = 'connecting' | 'open' | 'replaced'

interface Line {
  connect: (signal: AbortSignal) => Promise<Response>
  onEvent: (event: LiveEvent) => void
  onStatus: (status: LineStatus) => void
}

// The server speaks every ten seconds
const SILENCE_LIMIT = 25_000
const WAITS = [500, 1000, 2000, 5000, 10_000]

const pause = (duration: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      window.removeEventListener('online', done)
      resolve()
    }
    const timer = setTimeout(done, duration)
    window.addEventListener('online', done)
    signal.addEventListener('abort', done, { once: true })
  })

async function listenOnce({ connect, onEvent }: Line, closing: AbortSignal): Promise<'replaced' | 'lost'> {
  const attempt = new AbortController()
  const giveUp = () => attempt.abort()
  closing.addEventListener('abort', giveUp, { once: true })
  let watchdog = setTimeout(giveUp, SILENCE_LIMIT)
  try {
    const response = await connect(attempt.signal)
    if (!response.ok || !response.body) return 'lost'
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let rest = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done || closing.aborted) return 'lost'
      clearTimeout(watchdog)
      watchdog = setTimeout(giveUp, SILENCE_LIMIT)
      const messages = (rest + decoder.decode(value, { stream: true })).split('\n\n')
      rest = messages.pop()!
      for (const message of messages) {
        if (!message.startsWith('data: ')) continue
        const event = JSON.parse(message.slice(6)) as LiveEvent
        if (event.t === 'replaced') return 'replaced'
        onEvent(event)
      }
    }
  } catch {
    return 'lost'
  } finally {
    clearTimeout(watchdog)
    closing.removeEventListener('abort', giveUp)
    giveUp()
  }
}

// Keeps one stream open until closed
export function openLine(line: Line): () => void {
  const closing = new AbortController()
  let failures = 0
  const counted: Line = {
    ...line,
    onEvent: (event) => {
      if (event.t === 'ready') {
        failures = 0
        line.onStatus('open')
      }
      line.onEvent(event)
    },
  }
  async function keepOpen() {
    while (!closing.signal.aborted) {
      const ending = await listenOnce(counted, closing.signal)
      if (closing.signal.aborted) return
      line.onStatus(ending === 'replaced' ? 'replaced' : 'connecting')
      if (ending === 'replaced') return
      await pause(WAITS[Math.min(failures++, WAITS.length - 1)]!, closing.signal)
    }
  }
  void keepOpen()
  return () => closing.abort()
}

export const connectLive = (signal: AbortSignal) => async (dispatch: AppDispatch, getState: () => RootState) => {
  const token = getState().session.accessToken
  const response = await fetch(new Request(`${window.location.origin}/api/live`, { headers: { Authorization: `Bearer ${token}` }, signal }))
  // Another request may have refreshed already
  if (response.status === 401 && getState().session.accessToken === token) await dispatch(api.endpoints.restoreSession.initiate())
  return response
}
