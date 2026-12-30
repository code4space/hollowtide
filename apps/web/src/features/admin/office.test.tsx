import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AdminRole, AdminSelf, AuditEntry, Catalogue, FamiliarLine, OverviewView, Permission, PlayerLine, PlayerSheet } from '@hollowtide/contracts/admin'
import { mockApi } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { newRequestId } from './parts/requestId'
import { ago } from './parts/when'

const PERMISSIONS: Record<AdminRole, Permission[]> = {
  owner: ['players.read', 'players.recover', 'players.moderate', 'players.grant', 'players.unlock', 'players.reset', 'audit.read', 'staff.manage'],
  manager: ['players.read', 'players.recover', 'players.moderate', 'players.grant', 'players.unlock', 'audit.read'],
  support: ['players.read', 'players.recover', 'audit.read'],
}
const NOW = '2026-12-30T10:00:00.000Z'
const self = (role: AdminRole): AdminSelf => ({ id: 'a1', name: 'Nessa', role, permissions: PERMISSIONS[role], endsAt: NOW })
const line: PlayerLine = { id: 'p1', username: 'marlow', status: 'active', online: true, level: 4, familiars: 2, dust: 40, shards: 3, island: 'Drybell Cay', createdAt: NOW, lastSeenAt: null }
const entry: AuditEntry = { id: 7, at: NOW, admin: 'Nessa', player: { id: 'p1', name: 'marlow' }, action: 'resources', summary: 'Gave 100 dust', changes: [{ what: 'dust', before: 40, after: 140 }], reason: 'A broken shell', address: '10.0.0.9' }
const page = <T,>(rows: T[]) => ({ rows, total: rows.length, page: 1, pageCount: 1 })
const balances = { draw: 8, reed: 1, shell: 1, pearl: 1, moon: 0, dust: 40, shard: 3, amber: 0 } as PlayerSheet['balances']
const familiar: FamiliarLine = {
  id: 'c1', speciesId: 4, name: 'Miren', sprite: 'miren', tier: 3, role: 'Combat', elements: ['tide'], level: 12, exp: 0, star: 1, ranks: { role: 1, element: 1, signature: 1 },
  affinity: 0, bond: 'Wary', power: 300, temperament: 'Even', grown: false, caughtAt: NOW, removedAt: null, inTeam: true, busy: null,
}
const sheet = {
  ...line, statusUntil: null, statusNote: null, lastLoginAt: NOW, sessions: 1, exp: 10, expToNext: 200, balances, kinds: 2, team: [familiar], lineups: [], record: { wins: 3, losses: 1 }, duels: { rating: 1000, won: 0, lost: 0 },
  title: null, place: 'glade', millLevel: 1, towerBest: 0, guide: { step: 2, of: 11, title: 'Care' },
  islands: [{ id: 'drybell', name: 'Drybell Cay', cleared: 3, of: 12, finished: false, camps: [{ id: 'camp', name: 'Net Loft', reached: false }] }], sleepers: [{ id: 'harrowhull', name: 'Harrowhull', depth: 0, wins: 0, tries: 0 }],
  features: [{ id: 'tower', name: 'The Spire', open: false, granted: false, opensWith: 'Beat Tollgrim' }], recovery: { left: 5, of: 6, saved: true, officeCodeUntil: null }, busy: { battle: null, expedition: null, spire: null, duel: false, shifts: 0 },
} as unknown as PlayerSheet
const catalogue: Catalogue = {
  species: [
    { id: 4, name: 'Miren', sprite: 'miren', tier: 3, role: 'Combat', elements: ['tide'], family: 4, stage: { at: 1, of: 2 }, from: 'wild' }, { id: 5, name: 'Mirella', sprite: 'mirella', tier: 4, role: 'Combat', elements: ['tide'], family: 4, stage: { at: 2, of: 2 }, from: 'branch' },
    { id: 9, name: 'Tumbleslate', sprite: 'tumbleslate', tier: 3, role: 'Tanker', elements: ['gale', 'stone'], family: 9, stage: { at: 1, of: 1 }, from: 'wild' },
  ],
  resources: [{ id: 'dust', name: 'Dust', group: 'currency' }, { id: 'shard', name: 'Shards', group: 'currency' }],
  limits: { star: 5, levelsPerStar: 30, rank: 5, affinity: 1000, level: 60, millLevel: 5, guide: 11, spire: 100, amount: 1_000_000 }, bonds: [{ name: 'Wary', at: 0 }, { name: 'Curious', at: 60 }], roles: [],
}
const overview: OverviewView = { players: 12, online: 1, today: 3, week: 8, joinedWeek: 2, blocked: 0, openRecoveries: 0, joined: [{ day: '2026-12-29', count: 0 }, { day: '2026-12-30', count: 4 }], newest: [line], recent: [entry] }

function office(role: AdminRole | null, more: Parameters<typeof mockApi>[0] = {}) {
  let inside = role
  const refused = { status: 401, body: { error: { code: 'unauthorized', message: 'Sign in first' } } }
  const guarded = (body: unknown) => () => (inside ? { body } : refused)
  const calls = mockApi({
    'GET admin/session': () => (inside ? { body: self(inside) } : refused), 'GET admin/overview': guarded(overview), 'GET admin/players': guarded(page([line])), 'GET admin/players/p1': guarded(sheet), 'GET admin/catalogue': guarded(catalogue),
    'GET admin/players/p1/familiars': guarded(page([familiar])), 'GET admin/players/p1/ledger': guarded(page([])), 'GET admin/players/p1/backups': guarded([]), 'GET admin/audit': guarded(page([entry])), 'GET admin/staff': guarded([]), ...more,
  })
  return { calls, become: (next: AdminRole | null) => { inside = next }, sent: (key: string) => calls.filter((call) => call.key === key) }
}
const type = (id: string, value: string) => fireEvent.change(screen.getByTestId(id), { target: { value } })
const press = (id: string) => fireEvent.click(screen.getByTestId(id))
const isOff = (id: string) => screen.getByTestId<HTMLButtonElement>(id).disabled

describe('the door', () => {
  it('asks for a name, says when it was wrong, and opens', async () => {
    let isRight = false
    const { become, sent, calls } = office(null, { 'POST admin/session': () => (isRight ? { body: self('owner') } : { status: 401, body: { error: { code: 'bad_credentials', message: 'Wrong name or password' } } }) })
    renderApp('/admin')
    fireEvent.change(await screen.findByTestId('adm-name'), { target: { value: ' Nessa ' } })
    type('adm-password', 'not this one')
    press('adm-enter')
    expect((await screen.findByRole('alert')).textContent).toBe('Wrong name or password')
    expect(screen.getByTestId<HTMLInputElement>('adm-name').value).toBe(' Nessa ')
    isRight = true
    become('owner')
    press('adm-enter')
    expect((await screen.findByTestId('adm-me')).textContent).toBe('Nessa')
    expect(sent('POST admin/session')[1]!.body).toEqual({ name: 'Nessa', password: 'not this one' })
    expect(calls.every(({ headers }) => headers.get('X-Requested-With') === 'office')).toBe(true)
    // Nothing of the game was asked
    expect(calls.every(({ key }) => key.includes(' admin/'))).toBe(true)
  })

  it('sets a first password with a code, typed twice', async () => {
    const { sent } = office(null, { 'POST admin/setup': () => ({ status: 400, body: { error: { code: 'bad_code', message: 'That code does not work' } } }) })
    renderApp('/admin/setup')
    fireEvent.change(await screen.findByTestId('adm-code'), { target: { value: 'AAAA' } })
    type('adm-password', 'too short')
    type('adm-again', 'too short')
    press('adm-enter')
    expect(await screen.findByText('Use at least 12 characters')).toBeTruthy()
    type('adm-password', 'four quiet words here')
    press('adm-enter')
    expect(await screen.findByText('The two passwords are not the same')).toBeTruthy()
    expect(sent('POST admin/setup')).toHaveLength(0)
    type('adm-again', 'four quiet words here')
    press('adm-enter')
    expect((await screen.findByRole('alert')).textContent).toBe('That code does not work')
  })

  it('closes as soon as the server no longer knows the session', async () => {
    const { become } = office('owner')
    renderApp('/admin')
    await screen.findByTestId('adm-tile-players')
    become(null)
    fireEvent.click(screen.getByTestId('adm-nav-players'))
    expect(await screen.findByTestId('adm-door')).toBeTruthy()
    expect(screen.queryByTestId('adm-shell')).toBeNull()
  })
})

describe('what a role sees', () => {
  it('keeps every changing button from support', async () => {
    office('support')
    const { router } = renderApp('/admin/players/p1/purse')
    expect((await screen.findByTestId('own-dust')).textContent).toBe('40')
    expect(screen.queryByTestId('change-dust')).toBeNull()
    expect(screen.queryByTestId('adm-nav-staff')).toBeNull()
    fireEvent.click(screen.getByTestId('file-tab-familiars'))
    await screen.findByTestId('familiar-table')
    expect(['give-open', 'familiar-edit', 'familiar-remove'].filter((id) => screen.queryByTestId(id))).toEqual([])
    fireEvent.click(screen.getByTestId('file-tab-account'))
    expect(await screen.findByTestId('recovery-open')).toBeTruthy()
    expect(['status-suspended', 'status-banned', 'signout-open', 'reset-open'].filter((id) => screen.queryByTestId(id))).toEqual([])
    await act(() => router.navigate('/admin/staff'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'))
  })
  it('lets a manager give, but not reset', async () => {
    office('manager')
    renderApp('/admin/players/p1/account')
    expect(await screen.findByTestId('status-banned')).toBeTruthy()
    expect(screen.queryByTestId('reset-open')).toBeNull()
  })
})

describe('a change', () => {
  it('sends only what differs, with a number of its own and the reason', async () => {
    const { sent } = office('owner', { 'POST admin/players/p1/resources': () => ({ body: entry }) })
    renderApp('/admin/players/p1/purse')
    await screen.findByTestId('change-dust')
    expect(isOff('purse-open')).toBe(true)
    type('change-dust', '+100')
    type('change-shard', '-99')
    press('purse-open')
    const changes = within(screen.getByTestId('deed-sheet')).getByTestId('adm-changes')
    // Nobody can lose more than they own
    expect([...changes.children].map((item) => item.textContent)).toEqual(['Dust40→140', 'Shards3→0'])
    expect(isOff('deed-go')).toBe(true)
    type('deed-reason', '  A broken shell ')
    press('deed-go')
    await waitFor(() => expect(screen.queryByTestId('deed-sheet')).toBeNull())
    expect(sent('POST admin/players/p1/resources')[0]!.body).toEqual({ requestId: expect.stringMatching(/^[0-9a-f-]{36}$/), reason: 'A broken shell', changes: { dust: 100, shard: -3 } })
    expect(await screen.findByText('Gave 100 dust')).toBeTruthy()
    expect(sent('GET admin/players/p1').length).toBeGreaterThan(1)
  })

  it('keeps its number when it is sent again, and believes an answer that was lost', async () => {
    let tries = 0
    const { sent } = office('owner', { 'POST admin/players/p1/sign-out': () => (++tries === 1 ? { status: 503, body: { error: { code: 'x', message: 'The harbour is closed' } } } : { status: 409, body: { error: { code: 'already_done', message: 'Done before' } } }) })
    renderApp('/admin/players/p1/account')
    fireEvent.click(await screen.findByTestId('signout-open'))
    type('deed-reason', 'Lost a phone')
    press('deed-go')
    expect((await screen.findByRole('alert')).textContent).toBe('The harbour is closed')
    press('deed-go')
    await waitFor(() => expect(screen.queryByTestId('deed-sheet')).toBeNull())
    const [first, second] = sent('POST admin/players/p1/sign-out').map(({ body }) => (body as { requestId: string }).requestId)
    expect(second).toBe(first)
  })

  it('that hurts needs the name typed by hand', async () => {
    const { sent } = office('owner', { 'POST admin/players/p1/status': () => ({ body: { ...entry, summary: 'Banned marlow' } }) })
    renderApp('/admin/players/p1/account')
    fireEvent.click(await screen.findByTestId('status-banned'))
    type('deed-reason', 'Sold accounts')
    type('deed-confirm', 'Marlow')
    expect(isOff('deed-go')).toBe(true)
    type('deed-confirm', 'marlow')
    press('deed-go')
    expect(await screen.findByText('Banned marlow')).toBeTruthy()
    expect(sent('POST admin/players/p1/status')[0]!.body).toMatchObject({ status: 'banned', until: null, note: '', confirm: 'marlow' })
  })

  it('gives a Familiar that was searched for, after a second look', async () => {
    const { sent } = office('manager', { 'POST admin/players/p1/familiars': () => ({ body: { ...entry, summary: 'Gave 2 Mirella' } }) })
    renderApp('/admin/players/p1/familiars')
    fireEvent.click(await screen.findByTestId('give-open'))
    fireEvent.change(await screen.findByTestId('species-search'), { target: { value: 'mirel' } })
    await waitFor(() => expect(screen.queryByTestId('species-9')).toBeNull())
    expect(isOff('give-next')).toBe(true)
    press('species-5')
    press('give-separate')
    type('give-count', '2')
    type('shape-star', '2')
    type('shape-level', '99')
    press('give-next')
    expect(sent('POST admin/players/p1/familiars')).toHaveLength(0)
    type('deed-reason', 'Prize')
    press('deed-go')
    expect(await screen.findByText('Gave 2 Mirella')).toBeTruthy()
    // Two stars end at level 60
    expect(sent('POST admin/players/p1/familiars')[0]!.body).toMatchObject({ speciesId: 5, count: 2, as: 'separate', shape: { level: 60, star: 2, ranks: { role: 1, element: 1, signature: 1 }, affinity: 0 } })
  })

  it('shows a reset code once', async () => {
    office('support', { 'POST admin/players/p1/recovery': () => ({ body: { code: 'ABCD-EFGH-JKLM', until: NOW } }) })
    renderApp('/admin/players/p1/account')
    fireEvent.click(await screen.findByTestId('recovery-open'))
    type('deed-reason', 'Knew the team')
    press('deed-go')
    expect((await screen.findByTestId('issued-code')).textContent).toBe('ABCD-EFGH-JKLM')
    press('code-done')
    expect(screen.queryByTestId('issued-code')).toBeNull()
  })
})

describe('lists', () => {
  it('keep search, filter and order in the address', async () => {
    const urls: string[] = []
    office('owner', { 'GET admin/players': (_body, request) => { urls.push(new URL(request.url).search); return { body: page([]) } } })
    const { router } = renderApp('/admin/players?status=banned&page=3')
    expect((await screen.findByTestId('adm-empty')).textContent).toContain('Nobody fits')
    expect(urls[0]).toBe('?page=3&status=banned&sort=seen&way=down')
    type('adm-search', 'mar')
    await waitFor(() => expect(urls.at(-1)).toBe('?page=1&search=mar&status=banned&sort=seen&way=down'))
    type('adm-sort', 'name')
    await waitFor(() => expect(urls.at(-1)).toBe('?page=1&search=mar&status=banned&sort=name&way=up'))
    expect(router.state.location.search).toBe('?status=banned&search=mar&sort=name&way=up')
  })
  it('show who changed what, and why', async () => {
    office('owner')
    renderApp('/admin/audit')
    const entries = await screen.findByTestId('adm-entries')
    for (const text of ['Gave 100 dust', 'A broken shell', 'Nessa', 'marlow', '10.0.0.9', '140']) expect(within(entries).getByText(text)).toBeTruthy()
  })
})

it('counts back in words', () => {
  const now = Date.parse(NOW)
  expect([10, 300, 7200, 86_400, 900_000].map((seconds) => ago(new Date(now - seconds * 1000).toISOString(), now))).toEqual(['just now', '5 minutes ago', '2 hours ago', 'yesterday', '10 days ago'])
})
it('numbers a request like the server wants it', () => {
  const ids = Array.from({ length: 50 }, newRequestId)
  expect(new Set(ids).size).toBe(50)
  for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
})
