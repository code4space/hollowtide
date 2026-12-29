import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AlmanacPage, CreatureView, EvolveResult, SkillView, SpeciesSource } from '@hollowtide/contracts'
import { creature, makeBattle, mockApi, player, signedInHandlers, species } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

type Handlers = typeof signedInHandlers
const ability = (id: string, slot: SkillView['slot'], patch: Partial<SkillView> = {}): SkillView => ({ ...creature.skills[0]!, id, slot, name: `${id} name`, ...patch })
const grownSpecies = { ...species, id: 5, name: 'Grownkin', elements: ['ember' as const, 'stone' as const], tier: 6 as const }
const ready: CreatureView = {
  ...creature,
  skills: [ability('knack', 'knack'), ability('kindle', 'element'), ability('stoke', 'signature', { grows: 'Also burns' })],
  evolutions: [{
    speciesId: 5, species: grownSpecies, whisper: 'The horns are winning.', ready: true, trial: null,
    needs: [{ kind: 'dust', text: '100 dust', known: true, met: true, progress: 100, target: 100, cost: 'dust' }],
    changes: { stats: { hp: 150, atk: 95, def: 58, spd: 80 }, role: 'Combat', knack: creature.skills[0]!, element: { name: 'scree name', description: 'Chips.' }, signature: { name: 'stoke name', description: 'Burns twice.' }, ultimate: creature.ultimate, trait: creature.trait, passive: creature.passive },
  }],
}
const grown: CreatureView = {
  ...ready, species: grownSpecies, stats: { hp: 150, atk: 95, def: 58, spd: 80 }, evolutions: [],
  skills: [ability('knack', 'knack'), ability('scree', 'element'), ability('stoke', 'signature', { description: 'Burns twice.' })],
}
const answer: EvolveResult = { creature: grown, from: { species, stats: creature.stats, power: 300 }, balances: { ...player.balances, dust: 200 } }

const pageFor = (id: number, source: SpeciesSource) => ({
  entry: { id, chapter: 'ember', family: 1, state: 'befriended', species: grownSpecies, knowledge: 1, epithet: 'Nobody\u2019s Fool', rumour: '', source },
  nature: 'It stands its ground.', secrets: [], family: [], knowledge: { level: 1, name: 'Met', next: null },
}) as unknown as AlmanacPage

function open(path: string, handlers: Handlers = {}) {
  let evolved = false
  const calls = mockApi({
    ...signedInHandlers,
    'GET roster/c1': () => ({ body: evolved ? grown : ready }),
    'POST roster/c1/evolve': () => {
      evolved = true
      return { body: answer }
    },
    'GET almanac/4': () => ({ body: pageFor(4, 'wild') }),
    'GET almanac/5': () => ({ body: pageFor(5, 'wild') }),
    ...handlers,
  })
  renderApp(path)
  return calls
}
const click = async (id: string) => fireEvent.click(await screen.findByTestId(id))
const escape = async () => act(async () => { fireEvent(screen.getByTestId('evolution-show'), new Event('cancel', { cancelable: true })) })

describe('the page of a driftkin', () => {
  it('shows every need as a knot and keeps riddles as riddles', async () => {
    open('/collection/c1?page=evolution', { 'GET roster/c1': () => ({ body: creature }) })
    const path = within(await screen.findByTestId('path-5'))
    expect(path.getByText('Reach level 16').closest('li')?.dataset.knot).toBe('loose')
    expect(path.getByText('It wants something clear.').closest('li')?.dataset.knot).toBe('sketch')
    expect(screen.queryByTestId('evolve-5')).toBeNull()
  })

  it('tells the facts of every ability and of the ultimate', async () => {
    open('/collection/c1?page=abilities')
    const ultimate = within(await screen.findByTestId('ultimate-card'))
    expect(ultimate.getByText('Nova')).toBeTruthy()
    expect(ultimate.getByText('240% damage').closest('li')!.querySelector('img')).toBeTruthy()
    expect(screen.getAllByText('100% damage').length).toBe(ready.skills.length)
  })

  it('shows an ability on the stage, by the rules of the server', async () => {
    const battle = makeBattle()
    const calls = open('/collection/c1?page=abilities', { 'GET roster/c1/rehearsal': () => ({ body: { battle, after: { ...battle, version: 2 }, events: [] } }) })
    fireEvent.click(await screen.findByRole('button', { name: 'Watch Nova' }))
    expect(await screen.findByTestId('theatre')).toBeTruthy()
    expect(within(screen.getByTestId('watch')).getByText('240% damage')).toBeTruthy()
    expect(calls.filter(({ key }) => key === 'GET roster/c1/rehearsal')).toHaveLength(1)
    fireEvent.click(screen.getByTestId('modal-close'))
    expect(screen.queryByTestId('theatre')).toBeNull()
  })

  it('raises an ability through the server', async () => {
    const calls = open('/collection/c1?page=abilities', { 'POST roster/c1/skill': () => ({ body: { ...ready, skills: ready.skills.map((skill) => ({ ...skill, rank: 2 })) } }) })
    await click('open-rank-kindle')
    await click('upgrade-skill-kindle')
    await waitFor(() => expect(calls.find(({ key }) => key === 'POST roster/c1/skill')?.body).toEqual({ skillId: 'kindle' }))
  })
})

describe('evolving', () => {
  it('compares first, and spends nothing when the player turns back', async () => {
    const calls = open('/collection/c1?page=evolution')
    await click('evolve-5')
    const choice = within(await screen.findByTestId('evolve-choice'))
    expect(choice.getByText('+30')).toBeTruthy()
    expect(choice.getByText('\u22122')).toBeTruthy()
    expect(choice.getByText(/cannot be undone/)).toBeTruthy()
    expect(choice.getByText(/200 left/)).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByTestId('evolve-cancel'))
    await click('evolve-cancel')
    expect(screen.queryByTestId('evolve-choice')).toBeNull()
    expect(calls.some(({ key }) => key.startsWith('POST roster'))).toBe(false)
  })

  it('can be skipped, tells the news and leaves the new form on the page', async () => {
    const calls = open('/collection/c1?page=evolution')
    await click('evolve-5')
    await click('evolve-confirm')
    await click('evolve-skip')
    expect((await screen.findByTestId('evolved-name')).textContent).toContain('Grownkin')
    expect(await screen.findByText('Nobody\u2019s Fool')).toBeTruthy()
    expect(screen.getByTestId('news-scree').dataset.fate).toBe('new')
    expect(screen.getByTestId('news-stoke').dataset.fate).toBe('grown')
    expect(screen.queryByTestId('news-knack')).toBeNull()
    await click('evolve-done')
    expect(screen.queryByTestId('evolution-show')).toBeNull()
    expect(await screen.findByRole('heading', { name: 'Grownkin' })).toBeTruthy()
    expect(calls.find(({ key }) => key === 'POST roster/c1/evolve')?.body).toEqual({ targetSpeciesId: 5 })
  })

  it('takes Escape as a skip first and as a goodbye after', async () => {
    open('/collection/c1?page=evolution')
    await click('evolve-5')
    await click('evolve-confirm')
    await screen.findByTestId('evolve-skip')
    await escape()
    expect(await screen.findByTestId('evolve-done')).toBeTruthy()
    await escape()
    expect(screen.queryByTestId('evolution-show')).toBeNull()
  })

  it('writes the page of a hidden form before it goes on', async () => {
    open('/collection/c1?page=evolution', { 'GET almanac/5': () => ({ body: pageFor(5, 'branch') }) })
    await click('evolve-5')
    await click('evolve-confirm')
    await click('evolve-skip')
    await screen.findByText('Nobody\u2019s Fool')
    await click('evolve-done')
    expect((await screen.findByTestId('lost-page')).textContent).toContain('Grownkin')
    await click('evolve-done')
    expect(screen.queryByTestId('evolution-show')).toBeNull()
  })

  it('comes back to the paths when the server says no', async () => {
    open('/collection/c1?page=evolution', { 'POST roster/c1/evolve': () => ({ status: 409, body: { error: { code: 'NOT_READY', message: 'It is not ready yet' } } }) })
    await click('evolve-5')
    await click('evolve-confirm')
    expect(await screen.findByText('It is not ready yet')).toBeTruthy()
    expect(screen.queryByTestId('evolution-show')).toBeNull()
    expect(screen.getByTestId('path-5')).toBeTruthy()
  })
})

describe('the collection', () => {
  const crowd = (page: number) => Array.from({ length: 2 }, (_, index) => ({ ...creature, id: `p${page}-${index}`, species: { ...species, id: 40 + index } }))
  const roster: Handlers = {
    'GET roster': (_body, request) => {
      const params = new URL(request.url).searchParams
      const page = Number(params.get('page'))
      if (params.get('ready') === 'true') return { body: { creatures: [ready], total: 1, page: 1, pageCount: 1 } }
      return { body: { creatures: crowd(page), total: 6, page, pageCount: 3 } }
    },
  }

  it('asks the server for the ready ones', async () => {
    open('/collection?ready=1', roster)
    await waitFor(() => expect(screen.getAllByTestId('creature-tile')).toHaveLength(1))
    expect(screen.getByTestId('creature-tile').getAttribute('aria-label')).toContain('ready to evolve')
  })

  it('turns pages and filters through the server', async () => {
    const seen: string[] = []
    open('/collection', { 'GET roster': (body, request) => {
      seen.push(new URL(request.url).search)
      return roster['GET roster']!(body, request)
    } })
    await click('page-next')
    await waitFor(() => expect(seen.some((query) => query.includes('page=2'))).toBe(true))
    await click('roster-filter')
    await click('roster-element-tide')
    await waitFor(() => expect(seen.at(-1)).toContain('element=tide'))
    expect(seen.at(-1)).toContain('page=1')
  })

  it('changes the team and saves it', async () => {
    const calls = open('/collection', { ...roster, 'PUT player/loadout': () => ({ body: player }) })
    await click('change-team')
    fireEvent.click((await screen.findAllByTestId('pick-tile'))[0]!)
    await click('team-done')
    await waitFor(() => expect(calls.find(({ key }) => key === 'PUT player/loadout')?.body).toEqual({ creatureIds: ['c1', 'p1-0'] }))
  })
})
