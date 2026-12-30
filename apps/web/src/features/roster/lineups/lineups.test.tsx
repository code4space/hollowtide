import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LineupsView, SavedLineup } from '@hollowtide/contracts'
import { crowd, mockCrew } from '../../../test/crew'
import { makeCaptainSheet, makeLook, makeReport, scoutedIds } from '../../../test/fixtures'
import { settingsChanged } from '../../settings/settingsSlice'
import { makeAxes, makeDryRun, makeLineups } from '../../../test/lineups'
import { listen } from '../../../test/heard'
import { renderApp } from '../../../test/renderApp'

type Handlers = Parameters<typeof mockCrew>[1]
const report = (ids: string[]) => makeReport({ axes: makeAxes({ burst: ids.includes('d') ? 30 : 70, staying: ids.includes('d') ? 80 : 40 }) })
const scouts: Handlers = {
  'GET roster/scout': (_body, request) => ({ body: { team: report(scoutedIds(request, 'team')), looks: scoutedIds(request, 'looks').map((id) => makeLook(id)) } }),
}
async function prepare(view: LineupsView = makeLineups(), more: Handlers = {}, team = ['a', 'b', 'c']) {
  const mock = mockCrew(team, { ...scouts, 'GET roster/lineups': () => ({ body: view }), ...more })
  const app = renderApp('/prepare')
  // Twice when Dell is in the team
  await screen.findAllByRole('button', { name: /^Dell/ })
  return { ...mock, ...app }
}
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))
const type = (key: string) => act(async () => { fireEvent.keyDown(document.activeElement ?? document.body, { key }) })
const team = () => screen.getAllByTestId('tile-place').map((sign) => [sign.textContent, sign.closest('button')?.getAttribute('aria-label')?.split(',')[0]]).sort().map(([, name]) => name)
const sent = (calls: { key: string; body: unknown }[], key: string) => calls.filter((call) => call.key === key).map(({ body }) => body)
const kept = (slot: number, name: string, creatureIds: string[]): SavedLineup => ({ slot, name, creatureIds })

describe('ideas for a fight', () => {
  it('puts what suits first with a reason, and calls none of them best', async () => {
    await prepare()
    await click('open-ideas')
    const board = await screen.findByTestId('ideas-board')
    expect(within(board).getAllByRole('button').map((card) => card.getAttribute('data-testid'))).toEqual(['idea-burst', 'idea-balanced', 'idea-sustain'])
    expect(screen.getByTestId('idea-burst').textContent).toContain('They are slow, so be quick.')
    expect(within(screen.getByTestId('idea-burst')).getByRole('img', { name: 'Against these foes: 3 of 5' })).toBeTruthy()
    expect(board.textContent).not.toMatch(/best|optimal|recommended/i)
  })

  it('takes a team with one tap, says how to play it, and can be undone', async () => {
    await prepare()
    await click('open-ideas')
    await click('idea-balanced')
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('take-lineup').disabled).toBe(false))
    await click('take-lineup')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Dell', 'Cob']))
    expect(screen.queryByTestId('ideas-sheet')).toBeNull()
    expect(screen.getAllByTestId('team-note')[0]!.textContent).toBe('Even Keel. Let Dell draw the hits.')
    await click('team-undo')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Bay', 'Cob']))
  })

  it('shows who has a part in what ties them together', async () => {
    await prepare()
    await click('open-ideas')
    await click('idea-balanced')
    const links = within(await screen.findByTestId('plan'))
    await links.findAllByText('Ash')
    const held = () => [...document.querySelectorAll('.plan-crew li')].map((one) => one.getAttribute('data-held'))
    expect(held()).toEqual(['true', 'true', 'true'])
    await click('tie-1')
    expect(held()).toEqual(['true', 'false', 'true'])
    expect(screen.getByTestId('tie-text').textContent).toBe('Ash + Cob Cob leaves a burn, Ash sets it off.')
  })

  it('swaps in whoever would make it better, and visits who has to grow', async () => {
    await prepare()
    await click('open-ideas')
    await click('idea-burst')
    expect((await screen.findByTestId('grow-c')).getAttribute('href')).toBe('/collection/c')
    await click('upgrade-b2')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Bay', 'Dell']))
    expect(screen.getAllByTestId('team-note')[0]!.textContent).toBe('First Light, with Bay.')
  })

  it('steps back to all ideas with Escape before it closes', async () => {
    await prepare()
    await click('open-ideas')
    await click('idea-burst')
    await type('Escape')
    expect(await screen.findByTestId('ideas-board')).toBeTruthy()
    await type('Escape')
    await waitFor(() => expect(screen.queryByTestId('ideas-sheet')).toBeNull())
  })

  it('will not take somebody who is at the mill', async () => {
    const away = { ...crowd[3]!, awayUntil: '2030-01-01T00:00:00.000Z' }
    await prepare(makeLineups(), { 'GET roster/d': () => ({ body: away }) })
    await click('open-ideas')
    await click('idea-balanced')
    expect(await screen.findByText('Dell cannot come: at the mill.')).toBeTruthy()
    expect(screen.getByTestId<HTMLButtonElement>('take-lineup').disabled).toBe(true)
  })

  it('carries the commands that suit it, and keeps the others that fit', async () => {
    const { calls } = await prepare(makeLineups(), { 'GET captain': () => ({ body: makeCaptainSheet(['press', 'brace', 'gap', 'toll']) }), 'PUT captain': () => ({ body: makeCaptainSheet(['mend', 'press', 'brace', 'gap']) }) })
    await click('open-ideas')
    await click('idea-balanced')
    await click('equip')
    await waitFor(() => expect(sent(calls, 'PUT captain')).toEqual([{ commandIds: ['mend', 'press', 'brace', 'gap'] }]))
    expect(await screen.findByText('You carry them already.')).toBeTruthy()
  })
})

describe('two side by side', () => {
  it('lays an idea beside the team at hand, and says what differs most', async () => {
    await prepare()
    await click('open-ideas')
    await click('idea-burst')
    await click('compare-lineup')
    expect((await screen.findByTestId<HTMLSelectElement>('versus-left')).value).toBe('burst')
    expect(screen.getByTestId<HTMLSelectElement>('versus-right').value).toBe('own')
    const words = await screen.findByTestId('differences')
    expect([...words.children].map(({ textContent }) => textContent)).toEqual(['First Light acts sooner.', 'First Light hits harder early.', 'Your team stands longer.'])
    expect(within(screen.getByTestId('shape-pair')).getByText('First Light 9, Your team 7 of 10')).toBeTruthy()
  })

  it('never starts with the team at hand on both sides', async () => {
    const suitsBest = ['a', 'b', 'd']
    await prepare(makeLineups(), {}, suitsBest)
    await click('open-ideas')
    await click('lineups-tab-versus')
    expect((await screen.findByTestId<HTMLSelectElement>('versus-left')).value).toBe('own')
    expect(screen.getByTestId<HTMLSelectElement>('versus-right').value).toBe('balanced')
  })

  it('trades places when the same one is picked twice', async () => {
    await prepare()
    await click('open-ideas')
    await click('lineups-tab-versus')
    fireEvent.change(await screen.findByTestId('versus-left'), { target: { value: 'burst' } })
    expect(screen.getByTestId<HTMLSelectElement>('versus-left').value).toBe('burst')
    expect(screen.getByTestId<HTMLSelectElement>('versus-right').value).toBe('own')
  })
})

describe('trying a team out', () => {
  it('tries the team at hand, and tells the truth about it', async () => {
    const { calls } = await prepare(makeLineups(), { 'POST roster/dry-run': () => ({ body: makeDryRun({ falls: [{ id: 'c', name: 'Cob', share: 0.25 }, { id: 'a', name: 'Ada', share: 0 }] }) }) })
    await click('try-team')
    expect(await screen.findByText('Trying it out. Nothing is at stake.')).toBeTruthy()
    fireEvent.click(document.querySelector('.rehearse')!)
    expect((await screen.findByTestId('dry-run-won')).textContent).toBe('Won 8 of 12')
    const sheet = within(screen.getByTestId('dry-run'))
    for (const words of ['about 5 rounds', 'Cob 3 times', 'Shield Cob in round two.']) expect(sheet.getByText(words)).toBeTruthy()
    expect(sheet.queryByText(/^Ada/)).toBeNull()
    expect(document.querySelectorAll('.rehearse-tally [data-won="true"]')).toHaveLength(8)
    expect(sent(calls, 'POST roster/dry-run')).toEqual([{ creatureIds: ['a', 'b', 'c'] }])
  })

  it('offers another try when the connection fails', async () => {
    let tries = 0
    await prepare(makeLineups(), { 'POST roster/dry-run': () => (++tries === 1 ? { status: 500, body: {} } : { body: makeDryRun({ won: 0, falls: [], rounds: null }) }) })
    await click('try-team')
    fireEvent.click(document.querySelector('.rehearse')!)
    await click('retry')
    fireEvent.click(document.querySelector('.rehearse')!)
    expect((await screen.findByTestId('dry-run-won')).textContent).toBe('Won 0 of 12')
  })
})

describe('what a plan sounds like', () => {
  afterEach(() => vi.restoreAllMocks())
  const answer = { 'POST roster/dry-run': () => ({ body: makeDryRun() }) }
  const tried = async (more: Handlers = answer) => {
    const sounds = listen()
    await prepare(makeLineups(), more)
    sounds.forget()
    await click('try-team')
    return sounds
  }

  it('rolls the dice until the answer is shown, then writes the marks and says it once', async () => {
    const sounds = await tried()
    expect(sounds.looping()).toEqual(['diceRoll'])
    fireEvent.click(document.querySelector('.rehearse')!)
    await screen.findByTestId('dry-run-won')
    expect(sounds.looping()).toEqual([])
    const [marks, verdict] = [sounds.all('chalkTally'), sounds.all('reward')]
    expect([marks.length, verdict.length]).toEqual([1, 1])
    expect(verdict[0]!.at - marks[0]!.at).toBeGreaterThan(500)
    await click('dry-run-again')
    expect(sounds.looping()).toEqual(['diceRoll'])
    expect(verdict[0]!.stopped).not.toBeNull()
  })

  it('takes the dice away when somebody leaves in the middle, and says nothing later', async () => {
    const sounds = await tried()
    await click('modal-close')
    await waitFor(() => expect(sounds.looping()).toEqual([]))
    await act(async () => { await new Promise((done) => setTimeout(done, 1800)) })
    expect(sounds.names().filter((name) => name !== 'press')).toEqual(['open', 'diceRoll', 'shut'])
  })

  it('stops the dice when the connection fails', async () => {
    const sounds = await tried({ 'POST roster/dry-run': () => ({ status: 500, body: {} }) })
    fireEvent.click(document.querySelector('.rehearse')!)
    await screen.findByTestId('retry')
    expect(sounds.looping()).toEqual([])
    expect(sounds.count('chalkTally')).toBe(0)
  })

  it('only tells the result to calm eyes', async () => {
    const sounds = listen()
    const { store } = await prepare(makeLineups(), answer)
    act(() => void store.dispatch(settingsChanged({ reducedMotion: true })))
    sounds.forget()
    await click('try-team')
    await screen.findByTestId('dry-run-won')
    expect(sounds.names().filter((name) => !['open', 'press'].includes(name))).toEqual(['reward'])
  })

  it('pegs a lineup that is kept', async () => {
    const sounds = listen()
    await prepare(makeLineups(), { 'PUT roster/saved-lineups/1': () => ({ body: [] }) })
    await click('open-ideas')
    await click('idea-burst')
    await click('keep-lineup')
    await waitFor(() => expect(sounds.count('lineupKept')).toBe(1))
    expect(sounds.parts).toContain('plans')
  })
})

describe('lineups to find again', () => {
  it('keeps an idea in the first free place', async () => {
    const { calls } = await prepare(makeLineups({ saved: [kept(1, 'Old friends', ['a', 'c'])] }), { 'PUT roster/saved-lineups/2': () => ({ body: [kept(1, 'Old friends', ['a', 'c']), kept(2, 'First Light', ['a', 'b', 'd'])] }) })
    await click('open-ideas')
    await click('idea-burst')
    await click('keep-lineup')
    await waitFor(() => expect(sent(calls, 'PUT roster/saved-lineups/2')).toEqual([{ name: 'First Light', creatureIds: ['a', 'b', 'd'] }]))
    // Without asking for all the plans again
    await click('ideas-back')
    await click('lineups-tab-saved')
    expect(await screen.findByTestId('load-2')).toBeTruthy()
    expect(calls.filter(({ key }) => key === 'GET roster/lineups')).toHaveLength(1)
  })

  it('asks who makes room when every place is taken', async () => {
    const saved = [1, 2, 3, 4, 5, 6].map((slot) => kept(slot, `Crew ${slot}`, ['a', 'c']))
    const { calls } = await prepare(makeLineups({ saved }), { 'PUT roster/saved-lineups/3': () => ({ body: saved }) })
    await click('open-ideas')
    await click('idea-burst')
    await click('keep-lineup')
    expect((await screen.findByText(/Which one makes room/)).textContent).toContain('First Light')
    await click('replace-3')
    await waitFor(() => expect(sent(calls, 'PUT roster/saved-lineups/3')).toEqual([{ name: 'First Light', creatureIds: ['a', 'b', 'd'] }]))
  })

  it('takes, renames, and asks once before it forgets', async () => {
    const { calls } = await prepare(makeLineups({ saved: [kept(1, 'Old friends', ['a', 'd', 'c'])] }), { 'PUT roster/saved-lineups/1': () => ({ body: [kept(1, 'Reef crew', ['a', 'd', 'c'])] }), 'DELETE roster/saved-lineups/1': () => ({ body: [] }) })
    await click('open-ideas')
    await click('lineups-tab-saved')
    await click('rename-1')
    fireEvent.change(screen.getByTestId('lineup-name'), { target: { value: '  Reef crew ' } })
    await click('lineup-name-done')
    await waitFor(() => expect(sent(calls, 'PUT roster/saved-lineups/1')).toEqual([{ name: 'Reef crew', creatureIds: ['a', 'd', 'c'] }]))
    await click('forget-1')
    expect(sent(calls, 'DELETE roster/saved-lineups/1')).toHaveLength(0)
    await click('forget-sure-1')
    await waitFor(() => expect(sent(calls, 'DELETE roster/saved-lineups/1')).toHaveLength(1))
    await waitFor(() => expect(screen.queryByTestId('load-1')).toBeNull())
  })

  it('brings a kept one to the start', async () => {
    await prepare(makeLineups({ saved: [kept(1, 'Reef crew', ['a', 'd', 'c'])] }))
    await click('open-ideas')
    await click('lineups-tab-saved')
    await click('load-1')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Dell', 'Cob']))
  })

  it('takes the focus along into a plan and back to its card', async () => {
    await prepare()
    await click('open-ideas')
    const card = await screen.findByTestId('idea-burst')
    card.focus()
    fireEvent.click(card)
    await waitFor(() => expect(document.activeElement?.textContent).toBe('First Light'))
    screen.getByTestId('ideas-back').focus()
    await click('ideas-back')
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('idea-burst')))
  })

  it('says when somebody is gone, and still brings the others', async () => {
    await prepare(makeLineups({ saved: [kept(1, 'Old friends', ['a', 'lost', 'd'])] }))
    await click('open-ideas')
    await click('lineups-tab-saved')
    expect(await screen.findByText('One of them is no longer with you.')).toBeTruthy()
    await waitFor(() => expect(screen.getByTestId<HTMLButtonElement>('load-1').disabled).toBe(false))
    await click('load-1')
    await waitFor(() => expect(team()).toEqual(['Ash', 'Dell']))
  })
})

describe('the own team while it changes', () => {
  it('shows its shape, and what a change did to it', async () => {
    await prepare()
    const shape = within(await screen.findByTestId('own-shape'))
    expect(shape.getByText('Change somebody, and see what it does.')).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: /^Dell, level/ }))
    await click('berth-1')
    expect(await shape.findByText('Now it stands longer, but less of "Hits hard".')).toBeTruthy()
    expect(shape.getByText('8 of 10, more than before')).toBeTruthy()
  })

  it('stays quiet when the server knows no shape', async () => {
    await prepare(makeLineups(), { 'GET roster/scout': (_body, request) => ({ body: { team: makeReport(), looks: scoutedIds(request, 'looks').map((id) => makeLook(id)) } }) })
    await screen.findByTestId('team-preview')
    expect(screen.queryByTestId('own-shape')).toBeNull()
  })
})
