import type { Balances, CallResult, CallStop, Charm, GachaState, PlaceView, SpeciesView } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { errorMessage } from '../../../api/errors'
import type { AppStore } from '../../../app/store'
import type { SoundName } from '../../../audio/AudioManager'
import { audio } from '../../../audio/AudioManager'
import { CHARMS } from '../../../lib/game'
import { visitOf, type Visit } from '../show/Visit'
import { callFromTitle } from './pageTitle'
import { saveDraft, type Draft } from './plan'

type Why = CallStop | 'searches' | 'bait' | 'told' | 'lost' | 'refused'
// Waiting is the encounter that was left to the player
export interface End { why: Why; text: string; guest: SpeciesView | null; waiting?: string | null }
export interface Entry extends Pick<CallResult, 'guest' | 'outcome' | 'offers' | 'duplicate'> { id: number }
export type Spent = Partial<Record<Charm | 'draw', number>>
export interface Run {
  draft: Draft
  state: 'running' | 'stopping' | 'over'
  entries: readonly Entry[]
  spent: Spent
  // A first landing, still to be told
  arrival: PlaceView | null
  end: End | null
}
interface Sounds { play: (name: SoundName) => unknown }

// Long enough to read who came
const PACE = 900
const PURSE = ['draw', ...CHARMS] as const
export const baitIn = (spent: Spent) => CHARMS.reduce((sum, charm) => sum + (spent[charm] ?? 0), 0)
const sumOf = (a: Spent, b: Partial<Balances>): Spent => Object.fromEntries(PURSE.map((kind) => [kind, (a[kind] ?? 0) + (b[kind] ?? 0)]))
// What is gone from the purse although nobody told how
const missingFrom = (before: Balances, after: Balances): Spent => Object.fromEntries(PURSE.map((kind) => [kind, Math.max(0, before[kind] - after[kind])]))
const isRefusal = (error: unknown) => {
  const status = (error as { status?: unknown } | undefined)?.status
  return typeof status === 'number' && status >= 400 && status < 500
}
const OUTCOMES: Partial<Record<CallResult['outcome'], SoundName>> = { joined: 'caught', escaped: 'escape', passedBy: 'tick' }

// Calls one guest after the other. Lives outside the page, so no answer is ever lost with it
export class Mate {
  private run: Run | null = null
  // The newest word of the server, which the page hears a moment later
  private known: GachaState | undefined
  private wake: (() => void) | null = null
  private readonly listeners = new Set<() => void>()

  constructor(private readonly store: AppStore, private readonly visit: Pick<Visit, 'welcome'>, private readonly sounds: Sounds = audio, private readonly pace = PACE) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  getRun = () => this.run
  get isBusy() { return this.run !== null && this.run.state !== 'over' }

  private change(patch: Partial<Run>) {
    if (this.run) this.run = { ...this.run, ...patch }
    for (const listener of this.listeners) listener()
  }
  start = (draft: Draft) => {
    if (this.isBusy) return
    saveDraft(draft)
    this.known = api.endpoints.getGacha.select()(this.store.getState()).data
    this.run = { draft, state: 'running', entries: [], spent: {}, arrival: null, end: null }
    this.change({})
    this.sounds.play('mateTakes')
    void this.work()
  }
  // The guest who was asked for still comes, nobody after that
  stop = () => {
    if (this.run?.state !== 'running') return
    this.change({ state: 'stopping' })
    this.wake?.()
  }
  dismiss = () => {
    if (this.isBusy) return
    this.run = null
    this.change({})
  }

  private async work() {
    for (;;) {
      const enough = this.enough()
      if (enough) return this.finish(enough)
      const end = await this.callNext()
      if (end) return this.finish(end)
      await this.rest()
    }
  }
  private rest = () => new Promise<void>((resolve) => {
    if (this.run?.state !== 'running') return resolve()
    const timer = setTimeout(resolve, this.pace)
    this.wake = () => { clearTimeout(timer); resolve() }
  })

  // The limits of the player, which the server does not know
  private enough(): End | null {
    const { state, draft: { plan, limits }, spent } = this.run!
    if (state === 'stopping') return { why: 'told', text: 'Stopped, as you said.', guest: null }
    if ((spent.draw ?? 0) >= limits.searches) return { why: 'searches', text: `That was ${limits.searches === 1 ? 'the one search' : `all ${limits.searches} searches`} you gave me.`, guest: null }
    if (plan.offers > 0 && baitIn(spent) >= limits.bait) return { why: 'bait', text: `That was all the bait you gave me, ${limits.bait === 1 ? 'one charm' : `${limits.bait} charms`}.`, guest: null }
    return null
  }

  private async callNext(): Promise<End | null> {
    const { known: before, run } = this
    if (!before || !run) return { why: 'lost', text: 'I could not see the hollow, so I did not begin.', guest: null }
    const { draft: { plan, limits }, spent, entries } = run
    const offers = Math.min(plan.offers, limits.bait - baitIn(spent)) as typeof plan.offers
    this.sounds.play('mateCalls')
    const { data, error } = await this.store.dispatch(api.endpoints.callOnce.initiate({ plan: { ...plan, offers }, currentEncounterId: before.encounter?.id ?? null }, { track: false }))
    if (!data) return this.lookAgain(before, error)
    const { guest, outcome, offers: made, duplicate, spent: cost, stop, state } = data
    this.known = state
    this.change({ arrival: run.arrival ?? state.places.find(({ arrival }) => arrival?.length) ?? null, spent: sumOf(spent, cost), entries: guest ? [...entries, { id: entries.length, guest, outcome, offers: made, duplicate }] : entries })
    const heard = OUTCOMES[outcome]
    if (heard) this.sounds.play(heard)
    return stop && { ...stop, text: `${stop.text}.`, guest: guest?.species ?? null }
  }

  // Never asks twice for the same guest. The purse tells what it has cost
  private async lookAgain(before: GachaState, error: unknown): Promise<End> {
    const { data, isSuccess } = await this.store.dispatch(api.endpoints.getGacha.initiate(undefined, { forceRefetch: true, subscribe: false }))
    if (isSuccess) this.known = data
    if (isRefusal(error)) return { why: 'refused', text: errorMessage(error), guest: null }
    if (!isSuccess) return { why: 'lost', text: 'I lost the answer, so I stopped. Have a look at your purse before we go on.', guest: null }
    this.change({ spent: sumOf(this.run!.spent, missingFrom(before.balances, data.balances)) })
    return { why: 'lost', text: 'I lost an answer, so I stopped. What it cost is counted here, and the book of visitors knows who came.', guest: null }
  }

  private async finish(end: End) {
    const waits = this.known?.encounter ?? null
    callFromTitle(waits ? 'Somebody is waiting for you' : 'The first mate has stopped')
    this.sounds.play(end.why === 'told' ? 'mateGives' : 'mateNotices')
    // It comes in properly, and only then the page is free
    if (waits) await this.visit.welcome(waits)
    this.change({ state: 'over', end: { ...end, waiting: waits?.id ?? null } })
  }
}

const mates = new WeakMap<Visit, Mate>()
export function mateOf(store: AppStore): Mate {
  const visit = visitOf(store)
  const known = mates.get(visit)
  if (known) return known
  const mate = new Mate(store, visit)
  mates.set(visit, mate)
  return mate
}
