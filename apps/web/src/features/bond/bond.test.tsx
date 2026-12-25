import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CareResult } from '@hollowtide/contracts'
import { balances, player } from '../../test/fixtures'
import { answerAt, click, companionAt, creatureAt, escape, hold, open, playing, refusal, sent, without } from './testing'

const bubble = () => screen.getByTestId('bond-bubble')
const CARE = 'POST roster/c1/care'
const cares = (answer: CareResult) => ({ [CARE]: () => ({ body: answer }) })

describe('the Bond page', () => {
  it('is the first tab and says who this is', async () => {
    open(companionAt(32), {}, '/collection/c1')
    expect((await screen.findByTestId('bond-rank')).textContent).toBe('Curious')
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Bond', 'Nature', 'Abilities', 'Evolution'])
    expect(screen.getByTestId('bond-nature').textContent).toContain('Playful')
    expect(screen.getByTestId('bond-mood').textContent).toContain('Quite happy where it is')
    expect(bubble().textContent).toBe('It keeps one eye on you.')
    expect(screen.getByText('28 more to Friendly')).toBeTruthy()
    expect(screen.getByText(/never makes it stronger and never goes down/)).toBeTruthy()
  })

  it('hints at what is ahead without telling it', async () => {
    open(companionAt(70))
    expect((await screen.findByTestId('rung-2')).textContent).toContain('About the emote.')
    expect(screen.getByTestId('rung-2').getAttribute('aria-current')).toBe('step')
    const ahead = screen.getByTestId('rung-3').textContent
    expect(ahead).toContain('Something to wear and a scene for two.')
    expect(ahead).toContain('At 130 affinity')
    expect(screen.queryByText(/A Quiet Evening|Its accessory|Its skin/)).toBeNull()
  })

  it('shows tastes it found out, and how to find the others', async () => {
    open(companionAt(32, { tastes: { food: 'nut', gift: null, loves: 'play', dislikes: null, home: null } }))
    const tastes = within(await screen.findByTestId('bond-tastes'))
    expect(tastes.getByText('Ember Nut')).toBeTruthy()
    expect(tastes.getByText('Playing')).toBeTruthy()
    expect(tastes.getByText(/Try another present/)).toBeTruthy()
    expect(tastes.getAllByText('Not known yet.')).toHaveLength(3)
  })

  it('waits, tells what went wrong and asks again', async () => {
    let broken = true
    open(companionAt(32), { 'GET roster/c1/bond': () => (broken ? refusal('oops', 'The tide took it', 500) : { body: companionAt(32) }) })
    expect(await screen.findByTestId('skeleton')).toBeTruthy()
    expect((await screen.findByTestId('error-state')).textContent).toContain('The tide took it')
    broken = false
    await click('retry')
    expect(await screen.findByTestId('bond-page')).toBeTruthy()
  })

  it('stays hidden and silent until care is open', async () => {
    const { calls } = open(companionAt(32), playing(without('care', 'bonds')))
    expect(await screen.findByText('Strengths')).toBeTruthy()
    expect(screen.queryByTestId('kin-tab-bond')).toBeNull()
    expect(sent(calls, 'GET roster/c1/bond')).toHaveLength(0)
  })

  it('leaves out wishes, presents and practice until bonds are open', async () => {
    open(companionAt(32, { wishes: [] }), playing(without('bonds')))
    await screen.findByTestId('care-pet')
    expect(screen.queryByTestId('wish-list')).toBeNull()
    expect(screen.queryByTestId('care-gift')).toBeNull()
    expect(screen.queryByTestId('care-practise')).toBeNull()
    expect(screen.queryByText('Favourite present')).toBeNull()
  })
})

describe('doing something together', () => {
  it.each([
    ['loved', { gained: 4 }, '+4 affinity'],
    ['liked', { gained: 2 }, '+2 affinity'],
    ['shy', { gained: 1 }, '+1 affinity'],
    ['bored', { gained: 0 }, 'enough of it for today'],
    ['loved', { gained: 0 }, 'enough of it for today'],
    ['shy', { gained: 0 }, 'enough of it for today'],
  ] as const)('answers when it was %s with %o', async (outcome, patch, note) => {
    open(companionAt(32), cares(answerAt(32 + patch.gained, { outcome, ...patch, text: 'So it goes.' }, { spent: ['pet'] })))
    await click('care-pet')
    expect(await screen.findByTestId('care-answer')).toBeTruthy()
    expect(bubble().textContent).toContain('So it goes.')
    expect(bubble().textContent).toContain(note)
    expect(screen.getByTestId('care-pet').textContent).toContain('Enough today')
  })

  it('never promises what the server has not told', async () => {
    open(companionAt(32, { wishes: [] }))
    expect((await screen.findByTestId('care-rest')).textContent).toBe('RestOnce a day')
  })

  it('takes no for an answer, and remembers it', async () => {
    const tastes = { ...companionAt(32).tastes, dislikes: 'pet' as const }
    open(companionAt(32, { wishes: [] }), cares(answerAt(32, { outcome: 'disliked', gained: 0, text: 'It steps aside.', learned: ['dislikes'] }, { tastes, wishes: [] })))
    await click('care-pet')
    expect(await screen.findByText('Now you know: it could do without being petted.')).toBeTruthy()
    expect(bubble().textContent).not.toContain('enough of it')
    expect(bubble().textContent).not.toContain('affinity')
  })

  it('grants a wish from its list and moves the numbers only then', async () => {
    const granted = companionAt(32).wishes.map((wish) => ({ ...wish, granted: true }))
    const { calls } = open(companionAt(32), cares(answerAt(40, { gained: 8, wish: true }, { wishes: granted })))
    await screen.findByTestId('wish-pet')
    const release = hold('/care')
    await click('wish-pet')
    expect(screen.getByTestId('care-pet').dataset.doing).toBe('true')
    expect(screen.getByText('28 more to Friendly')).toBeTruthy()
    await release()
    expect(await screen.findByText('A wish came true')).toBeTruthy()
    expect(screen.getByText('20 more to Friendly')).toBeTruthy()
    expect(sent(calls, CARE)[0]).toMatchObject({ body: { act: 'pet' } })
    expect(screen.queryByTestId('wish-pet')).toBeNull()
  })

  it('sends one request for a double click', async () => {
    const { calls } = open(companionAt(32), cares(answerAt(34)))
    const button = await screen.findByTestId('care-talk')
    fireEvent.click(button)
    fireEvent.click(button)
    fireEvent.click(screen.getByTestId('care-rest'))
    await screen.findByTestId('care-answer')
    expect(sent(calls, CARE)).toHaveLength(1)
  })

  it('says so when it failed, and may be tried again', async () => {
    let broken = true
    open(companionAt(32), { [CARE]: () => (broken ? refusal('busy', 'The line is wet', 503) : { body: answerAt(34) }) })
    await click('care-talk')
    expect((await screen.findByRole('alert')).textContent).toBe('The line is wet')
    expect(screen.queryByTestId('care-answer')).toBeNull()
    broken = false
    await click('care-talk')
    expect(await screen.findByText('+2 affinity')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('can be done with the keys alone', async () => {
    open(companionAt(32))
    const first = await screen.findByTestId('kin-tab-bond')
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(screen.getByTestId('kin-tab-nature'))
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    await click('care-feed')
    // On the first treat there is
    expect(document.activeElement).toBe(screen.getByTestId('treat-plum'))
    await escape('treat-picker')
    expect(screen.queryByTestId('treat-picker')).toBeNull()
  })
})

describe('treats', () => {
  it('gives the chosen one, and only what is there', async () => {
    const { calls } = open(companionAt(32), cares(answerAt(36, { act: 'feed', outcome: 'loved', gained: 4, learned: ['food'] })))
    await click('care-feed')
    expect(screen.getByTestId('treat-plum').textContent).toContain('You have 2')
    expect((screen.getByTestId('treat-nut') as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByTestId('treat-nut').textContent).toContain('Its favourite')
    await click('treat-kelp')
    expect(await screen.findByText('Now you know: its favourite food is Ember Nut.')).toBeTruthy()
    expect(sent(calls, CARE)[0]).toMatchObject({ body: { act: 'feed', item: 'kelp' } })
  })

  it('says where they come from when the bag is empty', async () => {
    const { calls } = open(companionAt(32), playing({ ...player, balances: { ...balances, ribbon: 0 } }))
    await click('care-gift')
    expect(await screen.findByTestId('treats-empty')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'the Cove' })).toBeTruthy()
    expect(sent(calls, CARE)).toHaveLength(0)
  })
})

describe('a new rank', () => {
  it('tells several one after the other', async () => {
    open(companionAt(58), cares(answerAt(131, { gained: 73 })))
    await click('care-talk')
    const first = await screen.findByTestId('rank-up')
    expect(first.textContent).toContain('Testkin is Friendly')
    expect(first.textContent).toContain('Its emote')
    // A held Enter must not close it
    expect(document.activeElement?.tagName).toBe('P')
    await click('rank-up-next')
    expect(screen.getByTestId('rank-up').textContent).toContain('Testkin is Close')
    await click('rank-up-next')
    expect(screen.queryByTestId('rank-up')).toBeNull()
  })

  it('can be skipped at once', async () => {
    open(companionAt(58), cares(answerAt(131, { gained: 73 })))
    await click('care-talk')
    await screen.findByTestId('rank-up')
    await escape('rank-up')
    expect(screen.queryByTestId('rank-up')).toBeNull()
  })
})

describe('what it may wear', () => {
  const LOOK = 'PUT roster/c1/look'
  const stands = (part: string, on: boolean) => waitFor(() => expect(screen.getByTestId<HTMLInputElement>(`look-${part}`).checked).toBe(on))

  it('offers nothing before the first thing is there', async () => {
    open(companionAt(70))
    await screen.findByTestId('bond-page')
    expect(screen.queryByTestId('bond-wardrobe')).toBeNull()
  })

  it('changes at once and keeps the last choice', async () => {
    const worn = (accessory: boolean) => ({ ...companionAt(250), creature: creatureAt(250, { look: { skin: false, accessory, voice: false } }) })
    const { calls } = open(companionAt(250), { [LOOK]: (body) => ({ body: worn((body as { accessory: boolean }).accessory) }) })
    await screen.findByTestId('look-accessory')
    expect(screen.queryByTestId('look-skin')).toBeNull()
    const release = hold('/look')
    await click('look-accessory')
    await stands('accessory', true)
    await click('look-accessory')
    await stands('accessory', false)
    await release()
    await waitFor(() => expect(sent(calls, LOOK).map(({ body }) => body)).toEqual([{ accessory: true }, { accessory: false }]))
    await stands('accessory', false)
  })

  it('goes back when the server says no', async () => {
    open(companionAt(250), { [LOOK]: () => refusal('look_locked', 'It has not opened that yet') })
    await screen.findByTestId('look-voice')
    const release = hold('/look')
    await click('look-voice')
    await stands('voice', true)
    await release()
    await stands('voice', false)
    expect(screen.getByRole('alert').textContent).toBe('It has not opened that yet')
  })
})

describe('between the two of you', () => {
  const errand = { title: 'One Door', text: 'Knock on it.', progress: 3, target: 3, state: 'ready' as const, daily: true }

  it('counts an errand of many days in days', async () => {
    open(companionAt(361, { errand: { ...errand, progress: 1, state: 'active' } }))
    expect((await screen.findByTestId('bond-errand')).textContent).toContain('1 of 3 days')
  })
  it('finishes its errand and celebrates what that brings', async () => {
    const after = companionAt(401, { errand: { ...errand, state: 'done' } })
    const { calls } = open(companionAt(361, { errand }), { 'POST roster/c1/errand': () => ({ body: after }) })
    await click('finish-errand')
    expect((await screen.findByTestId('rank-up')).textContent).toContain('Testkin is Soulbound')
    expect(screen.getByTestId('bond-errand').dataset.state).toBe('done')
    expect(sent(calls, 'POST roster/c1/errand')).toHaveLength(1)
  })

  const lines = ['One.', 'Two.', 'Three.'].map((text) => ({ speaker: null, portrait: null, text }))
  const scenes = (seen: boolean) => [{ id: 'first', title: 'A Quiet Evening', opensAt: 3 as const, seen, lines }, { id: 'last', title: 'The End', opensAt: 5 as const, seen: false, lines: null }]

  it('plays a scene line by line and counts it once, at the end', async () => {
    const { calls } = open(companionAt(238, { scenes: scenes(false) }), { 'POST roster/c1/scenes': () => ({ body: companionAt(243, { scenes: scenes(true) }) }) })
    expect((await screen.findByTestId('bond-scenes')).textContent).not.toContain('The End')
    await click('scene-first')
    const player = within(await screen.findByTestId('scene-player'))
    expect(player.queryByText('Two.')).toBeNull()
    await click('scene-next')
    expect(player.getByText('Two.')).toBeTruthy()
    expect(sent(calls, 'POST roster/c1/scenes')).toHaveLength(0)
    await click('scene-next')
    await waitFor(() => expect(sent(calls, 'POST roster/c1/scenes')).toMatchObject([{ body: { sceneId: 'first' } }]))
    await act(async () => {})
    // The new rank waits for the scene
    expect(screen.queryByTestId('rank-up')).toBeNull()
    await click('scene-next')
    expect((await screen.findByTestId('rank-up')).textContent).toContain('Testkin is Devoted')
  })

  it('plays an old one again without asking', async () => {
    const { calls } = open(companionAt(140, { scenes: scenes(true) }))
    await click('scene-first')
    await click('scene-all')
    await click('scene-next')
    expect(screen.queryByTestId('scene-player')).toBeNull()
    expect(sent(calls, 'POST roster/c1/scenes')).toHaveLength(0)
  })

  it('keeps a scene open when the line breaks, and tries again', async () => {
    let broken = true
    const { calls } = open(companionAt(140, { scenes: scenes(false) }), {
      'POST roster/c1/scenes': () => (broken ? refusal('oops', 'The tide took it', 500) : { body: companionAt(145, { scenes: scenes(true) }) }),
    })
    await click('scene-first')
    await click('scene-all')
    expect((await screen.findByRole('alert')).textContent).toBe('The tide took it')
    broken = false
    await click('scene-retry')
    await waitFor(() => expect(screen.queryByTestId('scene-retry')).toBeNull())
    expect(sent(calls, 'POST roster/c1/scenes')).toHaveLength(2)
  })
})
