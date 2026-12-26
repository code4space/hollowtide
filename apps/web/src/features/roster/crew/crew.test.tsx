import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { createStore } from '../../../app/store'
import { Steering } from '../../../input/Steering'
import { atWidth, mockCrew } from '../../../test/crew'
import { makeLook, makeReport, scoutedIds } from '../../../test/fixtures'
import { Crew, useLineup, type CrewProps } from '.'

function Place({ team, ...crew }: Partial<CrewProps> & { team: string[] }) {
  const lineup = useLineup(team)
  return <Crew lineup={lineup} start={{ label: 'Go', run: () => {}, testId: 'go' }} {...crew} />
}
interface Setting { width?: number; team?: string[]; server?: Parameters<typeof mockCrew>[1] }
async function open(crew: Partial<CrewProps> = {}, { width = 1440, team = ['a', 'b', 'c'], server }: Setting = {}) {
  atWidth(width)
  const mock = mockCrew(team, server)
  render(<Provider store={createStore()}><MemoryRouter><Steering /><Place team={team} {...crew} /></MemoryRouter></Provider>)
  await screen.findByRole('button', { name: /^Dell/ })
  return mock
}
const tile = (name: string) => within(screen.getByTestId('roster-grid')).getByRole('button', { name: new RegExp(`^${name}, `) })
const inTeam = () => screen.queryAllByTestId('tile-place').map((sign) => `${sign.textContent} ${sign.closest('button')!.getAttribute('aria-label')!.split(',')[0]}`).sort()
const hover = (name: string) => fireEvent.pointerEnter(tile(name), { pointerType: 'mouse' })
const tap = (name: string) => {
  fireEvent.pointerDown(tile(name), { pointerType: 'touch' })
  fireEvent.click(tile(name), { detail: 1 })
}
const type = (key: string) => act(async () => { fireEvent.keyDown(document.activeElement ?? document.body, { key }) })
const reads = async (who: string) => {
  await waitFor(() => expect(screen.getByTestId('dossier').dataset.who).toBe(who))
  return within(screen.getByTestId('dossier'))
}
const TEAM = ['1 Ash', '2 Bay', '3 Cob']

describe('the check of the team', () => {
  it('asks with the level that waits, and warns even with free places', async () => {
    const worry = { id: 'outmatched', kind: 'worry' as const, icon: null, name: 'Level 40 waits there', text: 'Your team is about level 12.', seek: null }
    await open({ foes: { title: 'Somebody', kinds: [], level: 40 } }, {
      team: ['a'],
      server: { 'GET roster/scout': (_body, request) => ({ body: { team: makeReport({ worries: new URL(request.url).searchParams.get('level') === '40' ? [worry] : [] }), looks: scoutedIds(request, 'looks').map((id) => makeLook(id)) } }) },
    })
    const check = within(screen.getByTestId('team-preview'))
    expect(await check.findByText('Level 40 waits there')).toBeTruthy()
    expect(check.getByText('Room for two more.')).toBeTruthy()
  })
})

describe('reading about somebody', () => {
  it('follows the mouse without a click, and leaves the team alone', async () => {
    await open()
    await reads('a')
    hover('Dell')
    const dossier = await reads('d')
    expect(dossier.getByRole('heading', { name: 'Dell' })).toBeTruthy()
    expect(dossier.getByText(/Stands in front/)).toBeTruthy()
    expect(dossier.getByText('Draws hits')).toBeTruthy()
    for (const words of ['Ember', 'Nova', 'Blaze', 'Fever']) expect(dossier.getAllByText(words).length).toBeGreaterThan(0)
    expect(dossier.getByText('240% damage')).toBeTruthy()
    expect(inTeam()).toEqual(TEAM)
  })

  it('explains a word of the game where it stands', async () => {
    await open()
    const dossier = await reads('a')
    const word = dossier.getAllByRole('button', { name: 'burns' })[0]!
    const tip = document.getElementById(word.getAttribute('aria-describedby')!)!
    expect(tip.textContent).toContain('loses HP every turn')
    expect(tip.dataset.open).toBeUndefined()
    fireEvent.pointerUp(word, { pointerType: 'touch' })
    expect(tip.dataset.open).toBe('true')
    fireEvent.pointerDown(tile('Cob'), { pointerType: 'touch' })
    expect(tip.dataset.open).toBeUndefined()
  })

  it('opens a sheet for a thumb instead of picking, and turns to the next one', async () => {
    await open({}, { width: 375 })
    tap('Dell')
    expect((await screen.findByTestId('dossier-sheet')).dataset.who).toBe('d')
    expect(document.activeElement).toBe(screen.getByTestId('dossier-sheet'))
    expect(inTeam()).toEqual(TEAM)
    fireEvent.click(screen.getByTestId('sheet-next'))
    expect(screen.getByTestId('dossier-sheet').dataset.who).toBe('b2')
    expect(screen.getByTestId('dock-place-0')).toBeTruthy()
    fireEvent.click(screen.getByTestId('sheet-close'))
    expect(screen.queryByTestId('dossier-sheet')).toBeNull()
    expect(inTeam()).toEqual(TEAM)
  })

  it('keeps its page in a narrow window when the shelves slide under a resting mouse', async () => {
    await open({}, { width: 375 })
    fireEvent.pointerDown(tile('Dell'), { pointerType: 'mouse' })
    fireEvent.click(tile('Dell'), { detail: 1 })
    hover('Cob')
    await act(() => new Promise((resolve) => { setTimeout(resolve, 200) }))
    expect(screen.getByTestId('dossier-sheet').dataset.who).toBe('d')
  })

  it('goes into the dossier with a key, and back to the same portrait', async () => {
    await open()
    act(() => tile('Dell').focus())
    hover('Dell')
    await reads('d')
    await type('i')
    expect(document.activeElement).toBe(screen.getByTestId('dossier-pick'))
    await type('Escape')
    expect(document.activeElement).toBe(tile('Dell'))
    expect(inTeam()).toEqual(TEAM)
  })
})

describe('what somebody would change', () => {
  it('weighs all three places, names the best, and swaps there', async () => {
    await open()
    hover('Dell')
    const dossier = await reads('d')
    const places = [0, 1, 2].map((place) => dossier.getByTestId(`swap-${place}`))
    expect(places.map(({ dataset }) => dataset.best)).toEqual(['false', 'true', 'false'])
    expect(places[1]!.textContent).toContain('For Bay')
    expect(places[1]!.textContent).toContain('Brings Full Crew.')
    expect(dossier.getByTestId('dossier-pick').textContent).toContain('Bring it for Bay')
    fireEvent.click(dossier.getByTestId('dossier-pick'))
    await waitFor(() => expect(inTeam()).toEqual(['1 Ash', '2 Dell', '3 Cob']))
  })

  it('tells what goes missing when a member leaves', async () => {
    await open()
    hover('Cob')
    const dossier = await reads('c')
    expect(dossier.getByRole('heading', { name: 'If it leaves' })).toBeTruthy()
    expect(dossier.getByTestId('dossier-pick').textContent).toContain('Take it out')
  })

  it('still lets the player pick when the server cannot say', async () => {
    await open({}, { team: ['a', 'b'], server: { 'GET roster/scout': () => ({ status: 500, body: { error: { code: 'x', message: 'x' } } }) } })
    hover('Dell')
    const dossier = await reads('d')
    expect(await dossier.findByText(/You can still pick/)).toBeTruthy()
    fireEvent.click(dossier.getByTestId('dossier-pick'))
    await waitFor(() => expect(inTeam()).toEqual(['1 Ash', '2 Bay', '3 Dell']))
  })
})

describe('comparing', () => {
  it('holds one, shows where another differs, and swaps from there', async () => {
    await open()
    hover('Cob')
    fireEvent.click((await reads('c')).getByTestId('dossier-pin'))
    hover('Dell')
    const dossier = await reads('d')
    expect(within(dossier.getByTestId('beside')).getByText(/Only Dell/).parentElement!.textContent).toContain('Draws hits')
    expect(within(dossier.getByTestId('beside')).getByText(/Only Cob/).parentElement!.textContent).toContain('Heals')
    fireEvent.click(dossier.getByTestId('beside-open'))
    fireEvent.click(await screen.findByTestId('compare-pick-d'))
    await waitFor(() => expect(inTeam()).toEqual(['1 Ash', '2 Dell', '3 Cob']))
    expect(screen.queryByTestId('compare-pick-d')).toBeNull()
  })
})

describe('who cannot come', () => {
  const unavailable = new Map([['d', { why: 'Resting', remedy: 'Back after one more fight.' }]])

  it('says so on the tile, tells what would help, and never joins', async () => {
    await open({ unavailable }, { team: ['a', 'b'] })
    const dell = tile('Dell')
    expect(dell.getAttribute('aria-disabled')).toBe('true')
    expect(dell.textContent).toContain('Resting')
    expect(dell.getAttribute('aria-description')).toContain('Cannot come. Resting')
    fireEvent.click(dell)
    const dossier = await reads('d')
    expect(dossier.getByText('Back after one more fight.', { exact: false })).toBeTruthy()
    expect((dossier.getByTestId('dossier-pick') as HTMLButtonElement).disabled).toBe(true)
    expect(inTeam()).toEqual(['1 Ash', '2 Bay'])
  })

  it('keeps them out of a suggestion', async () => {
    let without: string | null = null
    const suggest = (_body: unknown, { url }: Request) => {
      without = new URL(url).searchParams.get('without')
      return { body: { creatureIds: ['a', 'b2', 'c'], text: 'A little stronger.' } }
    }
    await open({ unavailable }, { server: { 'GET roster/suggestion': suggest } })
    fireEvent.click(screen.getByTestId('suggest-team'))
    await waitFor(() => expect(without).toBe('d'))
  })
})

describe('the rules of a place', () => {
  it('says how many before anybody asks, and waits for all of them', async () => {
    const run = vi.fn()
    await open({ least: 3, start: { label: 'Go', run, testId: 'go' } }, { team: ['a', 'b'] })
    expect(screen.getByText('Exactly 3, no two of a kind.')).toBeTruthy()
    expect((screen.getByTestId('go') as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getAllByText('Pick 1 more.').length).toBeGreaterThan(0)
    await type('g')
    expect(run).not.toHaveBeenCalled()
    fireEvent.click(tile('Dell'))
    await waitFor(() => expect((screen.getByTestId('go') as HTMLButtonElement).disabled).toBe(false))
    await type('g')
    expect(run).toHaveBeenCalledOnce()
  })

  it('tells the server whom they are going to meet', async () => {
    let foes: string | null = null
    const scout = (_body: unknown, { url }: Request) => {
      foes = new URL(url).searchParams.get('foes')
      return { status: 500 }
    }
    await open({ foes: { title: 'Waiting there', kinds: [['stone', 'gale'], ['ember'], ['ember']] } }, { server: { 'GET roster/scout': scout } })
    await waitFor(() => expect(foes).toBe('stone.gale,ember'))
    expect(screen.getByRole('region', { name: 'Waiting there' })).toBeTruthy()
  })
})
