import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MillView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { listen } from '../../../test/heard'
import { renderApp } from '../../../test/renderApp'
import { familyAt } from '../../roster/testing'
import { WELCOME } from '../words'
import { household, makeForecast, makeMill, makeResult, makeWorker, mockMill, pupil, second, teacher } from './millView'

const HOUR = 3_600_000
const refusal = (code: string, message: string, status = 422) => ({ status, body: { error: { code, message } } })
const press = async (id: string) => fireEvent.click(await screen.findByTestId(id))
const sentOf = (calls: ReturnType<typeof mockMill>, key: string) => calls.filter((call) => call.key === key).map(({ body }) => body)

describe('the mill', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    // Everything is counted at once
    document.documentElement.dataset.motion = 'reduced'
  })

  it('is explained once, in three lines', async () => {
    mockMill(() => makeMill(), {}, { welcomed: false })
    renderApp('/mill')
    for (const line of WELCOME) {
      expect((await screen.findByTestId('mill-welcome')).textContent).toContain(line)
      await press('mill-welcome-next')
    }
    expect(await screen.findAllByTestId('mill-free')).toHaveLength(2)
    expect(JSON.parse(localStorage.getItem('hollowtide.mill.p1')!)).toMatchObject({ welcomed: true })
  })

  it('sends the best one off in two taps, and remembers the choice', async () => {
    let mill: MillView = makeMill()
    const calls = mockMill(() => mill, { 'POST mill/shifts': () => ({ status: 201, body: (mill = makeMill({ workers: [makeWorker(pupil, { ago: 0 })] })) }) })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    const send = await screen.findByRole('button', { name: 'Send Threadle' })
    expect((await screen.findByTestId('mill-hours-4')).closest('label')!.textContent).toContain('200 experiencelevel 3 to 7')
    fireEvent.click(screen.getByTestId('mill-hours-8'))
    fireEvent.click(send)
    await waitFor(() => expect(screen.queryByTestId('mill-send')).toBeNull())
    expect(sentOf(calls, 'POST mill/shifts')).toEqual([{ creatureId: 'p', program: 'wheel', hours: 8 }])
    expect((await screen.findByTestId('mill-worker-0')).textContent).toContain('Threadle')
    expect(JSON.parse(localStorage.getItem('hollowtide.mill.p1')!)).toMatchObject({ program: 'wheel', hours: 8 })
  })

  it('says where learning stops, and by whom', async () => {
    mockMill(() => makeMill(), { 'GET mill/forecast': () => ({ body: [1, 4, 8].map((hours) => makeForecast(hours, { capped: hours === 4, levelTo: 33 })) }) })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    expect((await screen.findByTestId('mill-ceiling')).textContent).toBe('Stops at level 33: that is as much as Krakenopy can show it.')
    fireEvent.click(screen.getByTestId('mill-hours-1'))
    expect(screen.queryByTestId('mill-ceiling')).toBeNull()
  })

  it('offers errands to the wanted element first, and keeps a locked program shut', async () => {
    mockMill(() => makeMill())
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    await press('mill-program-errands')
    expect(await screen.findByRole('button', { name: 'Send Yaklet' })).toBeTruthy()
    expect(screen.getByTestId('mill-program-songs')).toHaveProperty('disabled', true)
    expect(screen.getByText('Bring the mill to level 3')).toBeTruthy()
  })

  it('tells why somebody cannot go', async () => {
    mockMill(() => makeMill({ workers: [makeWorker(second)] }), {}, { crew: household.map((one) => (one.id === 'q' ? makeWorker(second).creature : one)) })
    renderApp('/mill')
    await press('mill-free')
    expect(await screen.findByTestId('mill-pick-q')).toHaveProperty('disabled', true)
    expect(screen.getByText('Yaklet: It is at the mill already.')).toBeTruthy()
    expect(screen.getByText('Krakenopy: Nobody at home knows more than it does.')).toBeTruthy()
  })

  it('never offers somebody who has just been sent off', async () => {
    let mill: MillView = makeMill()
    mockMill(() => mill, { 'POST mill/shifts': () => ({ status: 201, body: (mill = makeMill({ workers: [makeWorker(pupil, { ago: 0 })] })) }) })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    fireEvent.click(await screen.findByRole('button', { name: 'Send Threadle' }))
    await waitFor(() => expect(screen.queryByTestId('mill-send')).toBeNull())
    await press('mill-free')
    expect(await screen.findByTestId('mill-pick-p')).toHaveProperty('disabled', true)
  })

  it('has a kind word when everybody is out already', async () => {
    const team = household.map(({ id, level, species }) => ({ creatureId: id, name: species.name, sprite: species.sprite, element: species.elements[0]!, role: species.role, level, health: 1 }))
    mockMill(() => makeMill(), { 'GET adventure': () => ({ body: { islands: [], expedition: { team } } }) })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    expect(await screen.findByText('Nobody can go just now. Those who are out will be back.')).toBeTruthy()
    expect(screen.getByText('Threadle: It is out on an expedition.')).toBeTruthy()
    expect(screen.getByTestId('mill-send-off')).toHaveProperty('disabled', true)
  })

  it('keeps three at home', async () => {
    mockMill(() => makeMill(), {}, { crew: [teacher, second, pupil] })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    expect((await screen.findByTestId('mill-too-few')).textContent).toContain('Keep 3 at home')
    expect(screen.getByTestId('mill-send-off')).toHaveProperty('disabled', true)
  })

  it('passes on what the server refuses, and stays open', async () => {
    mockMill(() => makeMill(), { 'POST mill/shifts': () => refusal('in_battle', 'Threadle is in the middle of a fight') })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    fireEvent.click(await screen.findByRole('button', { name: 'Send Threadle' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Threadle is in the middle of a fight')
    expect(screen.getByTestId('mill-send')).toBeTruthy()
  })

  it('calls somebody home early, and says beforehand what stays', async () => {
    let mill = makeMill({ workers: [makeWorker(pupil, { ago: 2 })] })
    const calls = mockMill(() => mill, { 'POST mill/shifts/shift-p/home': () => ({ body: makeResult(pupil, { mill: (mill = makeMill()), early: true, expGained: 100, text: 'It looks back twice.' }) }) })
    renderApp('/mill')
    await press('mill-worker-0')
    expect((await screen.findByTestId('mill-keeps')).textContent).toBe('It keeps the 100 experience it has earned so far.')
    fireEvent.click(screen.getByTestId('mill-call-home'))
    const show = await screen.findByTestId('mill-homecoming')
    expect(await within(show).findByText('It looks back twice.')).toBeTruthy()
    expect(within(show).queryByTestId('mill-again')).toBeNull()
    expect(sentOf(calls, 'POST mill/shifts/shift-p/home')).toHaveLength(1)
  })

  it('welcomes whoever is done, and sends it back with the same choice', async () => {
    let mill = makeMill({ workers: [makeWorker(pupil, { ago: 5 })] })
    const calls = mockMill(() => mill, {
      'POST mill/shifts/shift-p/home': () => ({ body: makeResult(pupil, { mill: (mill = makeMill()), echoes: 1 }) }),
      'POST mill/shifts': () => ({ status: 201, body: (mill = makeMill({ workers: [makeWorker(pupil, { ago: 0 })] })) }),
    })
    renderApp('/mill')
    await press('mill-worker-0')
    const show = await screen.findByTestId('mill-homecoming')
    expect((await within(show).findByTestId('mill-echo')).textContent).toContain('+1 echo of its family')
    expect(within(show).getByRole('status').textContent).toBe('Level 3 to 5, 200 experience')
    await press('mill-again')
    await waitFor(() => expect(screen.queryByTestId('mill-homecoming')).toBeNull())
    expect(sentOf(calls, 'POST mill/shifts')).toEqual([{ creatureId: 'p', program: 'wheel', hours: 4 }])
  })

  it('brings all home at once, and goes on after one of them got lost', async () => {
    const both = [makeWorker(pupil, { ago: 5 }), makeWorker(second, { ago: 5 })]
    let [mill, broken] = [makeMill({ workers: both }), true]
    mockMill(() => mill, {
      'POST mill/shifts/shift-p/home': () => ({ body: makeResult(pupil, { mill: (mill = makeMill({ workers: [both[1]!] })) }) }),
      'POST mill/shifts/shift-q/home': () => (broken ? refusal('oops', 'The bell rope is stuck', 500) : { body: makeResult(second, { mill: (mill = makeMill()) }) }),
    })
    renderApp('/mill')
    await press('mill-all-home')
    expect((await screen.findByRole('alert')).textContent).toBe('The bell rope is stuck')
    expect(screen.getAllByTestId('mill-arrival')).toHaveLength(1)
    broken = false
    await press('mill-home-retry')
    await waitFor(() => expect(screen.getAllByTestId('mill-arrival')).toHaveLength(2))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })

  it('closes quietly when somebody came home on another device', async () => {
    let mill = makeMill({ workers: [makeWorker(pupil)] })
    mockMill(() => mill)
    renderApp('/mill')
    await press('mill-worker-0')
    await screen.findByTestId('mill-worker-sheet')
    mill = makeMill()
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    await waitFor(() => expect(screen.queryByTestId('mill-worker-sheet')).toBeNull())
    expect(await screen.findByText('It has come home already.')).toBeTruthy()
  })

  it('says what mending costs and what is missing', async () => {
    mockMill(() => makeMill())
    renderApp('/mill')
    await press('mill-raise-open')
    const sheet = await screen.findByTestId('mill-raise')
    expect(sheet.textContent).toContain('You have 300, 150 to go')
    expect(sheet.textContent).toContain('You have 0, 1 to go')
    expect(screen.getByTestId('mill-mend')).toHaveProperty('disabled', true)
  })

  it('mends the mill when everything is there', async () => {
    let mill = makeMill({ upgrade: { level: 3, cost: { dust: 200 }, brings: ['The Old Songs'] } })
    const calls = mockMill(() => mill, { 'POST mill/upgrade': () => ({ body: (mill = makeMill({ level: 3 })) }) })
    renderApp('/mill')
    await press('mill-raise-open')
    await press('mill-mend')
    await waitFor(() => expect(screen.queryByTestId('mill-raise')).toBeNull())
    expect(await screen.findByText('Level 3')).toBeTruthy()
    expect(sentOf(calls, 'POST mill/upgrade')).toHaveLength(1)
  })

  it('answers to keys', async () => {
    mockMill(() => makeMill({ workers: [makeWorker(pupil)] }))
    renderApp('/mill')
    await screen.findByTestId('mill-worker-0')
    fireEvent.keyDown(document.body, { key: '2' })
    expect(await screen.findByTestId('mill-send')).toBeTruthy()
  })
})

describe('reading', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    document.documentElement.dataset.motion = 'reduced'
  })

  it('shows what stays with it before a page is turned, and never offers more than helps', async () => {
    const calls = mockMill(() => makeMill({ owned: { notes: 9 } }), {
      'POST roster/p/read': (body) => ({ body: { creature: { ...pupil, level: 5 }, levelBefore: 3, expGained: 300, used: (body as { count: number }).count, balances: {}, text: 'It asks for the storm again.' } }),
    })
    renderApp('/mill')
    await press('mill-books-open')
    expect((await screen.findByTestId('mill-preview')).textContent).toBe('+150 experience, level 3 to 5')
    fireEvent.click(screen.getByTestId('mill-more'))
    expect(screen.getByTestId('mill-preview').textContent).toContain('+300 experience')
    fireEvent.click(screen.getByTestId('mill-read-aloud'))
    expect(await screen.findByText('It asks for the storm again.')).toBeTruthy()
    expect(sentOf(calls, 'POST roster/p/read')).toEqual([{ book: 'notes', count: 2 }])
  })

  it('stays with its listener, whoever would gain most afterwards', async () => {
    let crew = household
    mockMill(() => makeMill({ owned: { notes: 9 } }), {
      'GET roster': () => ({ body: { creatures: crew, total: crew.length, page: 1, pageCount: 1 } }),
      'POST roster/p/read': () => {
        const creature = { ...pupil, level: 30 }
        crew = household.map((one) => (one.id === 'p' ? creature : one))
        return { body: { creature, levelBefore: 3, expGained: 300, used: 1, balances: {}, text: 'It asks for the storm again.' } }
      },
    })
    renderApp('/mill')
    await press('mill-books-open')
    fireEvent.click(await screen.findByTestId('mill-read-aloud'))
    await screen.findByText('It asks for the storm again.')
    await waitFor(() => expect(within(screen.getByTestId('mill-picker')).getAllByRole('button')[0]!.textContent).not.toContain('Threadle'))
    expect(screen.getByText('It asks for the storm again.')).toBeTruthy()
  })

  it('will not read a memoir to somebody who needs a page', async () => {
    mockMill(() => makeMill({ owned: { memoir: 1 } }), {}, { crew: [{ ...teacher, level: 6 }, ...household.slice(2)] })
    renderApp('/mill')
    await press('mill-books-open')
    fireEvent.click(await screen.findByTestId('mill-pick-p'))
    expect(await screen.findByText(/nod off before the end/)).toBeTruthy()
    expect(screen.getByTestId('mill-read-aloud')).toHaveProperty('disabled', true)
  })

  it('has kind words for an empty shelf', async () => {
    mockMill(() => makeMill())
    renderApp('/mill')
    await press('mill-books-open')
    expect(await screen.findByText('The shelf is empty')).toBeTruthy()
  })
})

describe('time at the mill', () => {
  it('goes on by itself, and asks the server when somebody should be done', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
      const now = Date.now()
      const begun = { ago: 1.95, hours: 2, now }
      let mill = makeMill({ workers: [makeWorker(pupil, begun)] })
      mockMill(() => mill)
      renderApp('/mill')
      const card = await screen.findByTestId('mill-worker-0')
      expect(card.textContent).toContain('a few minutes')
      mill = makeMill({ workers: [makeWorker(pupil, { ...begun, ready: true })] })
      await act(() => vi.advanceTimersByTimeAsync(0.051 * HOUR))
      await waitFor(() => expect(screen.getByTestId('mill-worker-0').textContent).toContain('Work is done'))
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('what the mill sounds like', () => {
  const PLAIN = ['press', 'open', 'shut', 'hover', 'click']
  let sounds: ReturnType<typeof listen>
  const own = () => sounds.names().filter((name) => !PLAIN.includes(name))
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    sounds = listen()
  })
  afterEach(() => vi.restoreAllMocks())

  it('has the air of the mill under the song of the harbour', async () => {
    const visit = vi.spyOn(audio, 'visit')
    mockMill(() => makeMill())
    renderApp('/mill')
    await screen.findAllByTestId('mill-free')
    expect(visit.mock.calls.at(-1)?.[0]).toBe('mill')
    expect(sounds.tracks.at(-1)).toBe('harbor')
    expect(sounds.parts).toContain('mill')
  })

  it('sends somebody off with one sound', async () => {
    let mill: MillView = makeMill()
    mockMill(() => mill, { 'POST mill/shifts': () => ({ status: 201, body: (mill = makeMill({ workers: [makeWorker(pupil, { ago: 0 })] })) }) })
    renderApp('/mill')
    fireEvent.click((await screen.findAllByTestId('mill-free'))[0]!)
    fireEvent.click(await screen.findByRole('button', { name: 'Send Threadle' }))
    await waitFor(() => expect(own()).toEqual(['millOff']))
  })

  const twoHome = async () => {
    const both = [makeWorker(pupil, { ago: 5 }), makeWorker(second, { ago: 5 })]
    let mill = makeMill({ workers: both })
    mockMill(() => mill, {
      'POST mill/shifts/shift-p/home': () => ({ body: makeResult(pupil, { mill: (mill = makeMill({ workers: [both[1]!] })), echoes: 1, mastery: familyAt(5, 1) }) }),
      'POST mill/shifts/shift-q/home': () => ({ body: makeResult(second, { mill: (mill = makeMill()), echoes: 1, mastery: familyAt(6, 1) }) }),
    })
    const app = renderApp('/mill')
    await press('mill-all-home')
    await waitFor(() => expect(screen.getAllByTestId('mill-arrival')).toHaveLength(2))
    return app
  }

  it('brings everybody home once, counts up, and lets the echo ring in at the end', async () => {
    await twoHome()
    expect(sounds.count('millHome')).toBe(1)
    await waitFor(() => expect(sounds.count('echoIn')).toBe(2), { timeout: 6000 })
    const pitches = sounds.all('millCount').map(({ pitch }) => pitch!)
    expect(pitches.length).toBeGreaterThan(12)
    expect(Math.max(...pitches)).toBeGreaterThan(Math.min(...pitches) * 2)
    expect(sounds.all('millCount').at(-1)!.at).toBeLessThan(sounds.all('echoIn').at(-1)!.at)
    // Only the fifth echo brings a crest
    expect(sounds.count('familyRank')).toBe(1)
  })

  it('stops counting for whoever is in a hurry, and falls silent with the sheet', async () => {
    await twoHome()
    await waitFor(() => expect(sounds.count('millCount')).toBeGreaterThan(0))
    await press('mill-home-done')
    await screen.findAllByTestId('mill-echo')
    const counted = sounds.count('millCount')
    await act(async () => { await new Promise((done) => setTimeout(done, 400)) })
    expect(sounds.count('millCount')).toBe(counted)
    await press('mill-home-done')
    await waitFor(() => expect(sounds.all('echoIn').every(({ stopped }) => stopped !== null)).toBe(true))
  })

  const mending = async () => {
    let mill = makeMill({ upgrade: { level: 3, cost: { dust: 200 }, brings: ['The Old Songs'] } })
    mockMill(() => mill, { 'POST mill/upgrade': () => ({ body: (mill = makeMill({ level: 3 })) }) })
    const app = renderApp('/mill')
    await press('mill-raise-open')
    await press('mill-mend')
    await waitFor(() => expect(screen.queryByTestId('mill-raise')).toBeNull())
    return app
  }
  const aMoment = () => act(async () => { await new Promise((done) => setTimeout(done, 600)) })

  it('hammers when the dust flies, and once', async () => {
    await mending()
    expect(sounds.count('millMended')).toBe(0)
    await aMoment()
    expect(own()).toEqual(['millMended'])
  })

  it('does not hammer behind somebody who has left already', async () => {
    await mending()
    cleanup()
    await aMoment()
    expect(sounds.count('millMended')).toBe(0)
  })

  it('turns a damp page, reads, and stops with the book', async () => {
    mockMill(() => makeMill({ owned: { notes: 9 } }), {
      'POST roster/p/read': () => ({ body: { creature: { ...pupil, level: 5 }, levelBefore: 3, expGained: 300, used: 1, balances: {}, text: 'It asks for the storm again.' } }),
    })
    renderApp('/mill')
    await press('mill-books-open')
    fireEvent.click(await screen.findByTestId('mill-read-aloud'))
    await screen.findByText('It asks for the storm again.')
    const [page, voice] = [sounds.all('pageDamp')[0]!, sounds.all('murmur')[0]!]
    expect(voice.at).toBeGreaterThan(page.at + 300)
    await press('mill-read-done')
    await waitFor(() => expect(voice.stopped).not.toBeNull())
    expect([sounds.count('pageDamp'), sounds.count('murmur')]).toEqual([1, 1])
  })
})
