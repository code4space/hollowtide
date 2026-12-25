import type { Charm, EncounterView, GachaState, ThrowResult, Tier } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import type { AppStore } from '../../../app/store'
import { audio } from '../../../audio/AudioManager'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import { loadCreature } from '../../../stage/creature'
import { isConflict } from '../../../api/errors'
import { drawsLeft } from '../lanterns'
import { Director, type Act } from './Director'
import { markOffer, markSeen, openOffer, wereSeen, type Offered } from './memory'

type Flight = { kind: 'call'; party: boolean; before: GachaState } | ({ kind: 'offer' } & Offered)
interface Untold extends Offered { result: ThrowResult }
// Checking means the server is asked again what really happened
export interface Trouble { error: unknown; checking: boolean }

const FINE: Trouble = { error: null, checking: false }
// Slow pictures never hold up the guests for long
const PATIENCE = 2500
const pictures = (cast: readonly EncounterView[]) =>
  Promise.race([Promise.allSettled(cast.map(({ species }) => loadCreature(species.sprite))), wait(PATIENCE)])

// Requests live here and not in the page, so leaving it loses nothing
export class Visit {
  readonly director = new Director(audio, prefersReducedMotion, (act) => this.heard(act))
  private trouble = FINE
  private flight: Flight | null = null
  private untold: Untold | null = null
  private open = false
  private readonly listeners = new Set<() => void>()

  constructor(private readonly store: AppStore) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  getTrouble = () => this.trouble
  isOpen = () => this.open
  // The last thing the player knows while a search is on its way
  known = () => (this.flight?.kind === 'call' ? this.flight.before : null)
  private announce() {
    for (const listener of this.listeners) listener()
  }
  private admit(trouble: Trouble) {
    this.trouble = trouble
    this.announce()
  }
  private turn(open: boolean) {
    this.open = open
    this.announce()
  }

  private get state(): GachaState | undefined {
    return api.endpoints.getGacha.select()(this.store.getState()).data
  }

  // The page is there, with what the server said last
  enter = (state: GachaState) => {
    this.turn(true)
    const { flight, untold } = this
    if (flight) return this.resume(flight)
    if (untold) return this.tell(untold)
    // A check that is still running tells what it finds
    if (!this.trouble.checking) void this.catchUp(state)
  }
  leave = () => {
    this.turn(false)
    this.director.leave()
  }

  private resume(flight: Flight) {
    if (flight.kind === 'call') this.director.call(flight.party)
    else this.director.offer(flight.guest, flight.charm)
  }

  // Tells what the player has not seen yet, after a reload or a lost answer
  private async catchUp({ guests }: GachaState, error: unknown = null) {
    const offered = openOffer()
    if (offered) this.admit({ error, checking: true })
    const told = (offered !== null && (await this.recall(offered, guests))) || this.introduce(guests)
    this.admit(told ? FINE : { error, checking: false })
  }

  private introduce(guests: readonly EncounterView[]) {
    if (!this.open || !guests.length || wereSeen(guests)) return false
    this.director.reveal(guests)
    return true
  }

  // The mark stays until the player has heard the answer
  private async recall({ guest, charm }: Offered, guests: readonly EncounterView[]) {
    const now = guests.find(({ id }) => id === guest.id)
    const joined = now ? false : await this.hasJoined(guest.id)
    const { state } = this
    if (joined === undefined || !this.open || !state) return false
    if (now ? now.failedThrows === guest.failedThrows : !joined) {
      markOffer(null)
      return false
    }
    this.director.answer(guest, charm, { caught: joined, chance: guest.chances[charm], creature: null, duplicate: null, state })
    return true
  }

  // Undefined when nobody could say
  private async hasJoined(guest: string) {
    const { data, isSuccess } = await this.store.dispatch(api.endpoints.getVisitors.initiate(1, { forceRefetch: true, subscribe: false }))
    return isSuccess ? data.visitors.some(({ id, fate }) => id === guest && fate === 'joined') : undefined
  }

  private tell({ guest, charm, result }: Untold) {
    this.director.answer(guest, charm, result)
  }
  // Only now the player knows
  private heard(act: Act) {
    if (act.kind === 'reveal') markSeen(act.cast)
    if (act.kind !== 'answer') return
    this.untold = null
    markOffer(null)
  }

  // The answer is lost, not always what it was about
  private async stumble(error: unknown) {
    this.flight = null
    this.director.leave()
    this.admit({ error, checking: true })
    // A failed check still carries the old data
    const { data, isSuccess } = await this.store.dispatch(api.endpoints.getGacha.initiate(undefined, { forceRefetch: true, subscribe: false }))
    if (isSuccess) await this.catchUp(data, error)
    else this.admit({ error, checking: false })
  }

  private get free() {
    return !this.flight && !this.trouble.checking && this.director.getSnapshot().ready
  }

  search = async (party: boolean) => {
    const { state } = this
    if (!state || !this.free) return
    const { pity, partySize } = state
    const lowest: Tier = drawsLeft(pity) <= (party ? partySize : 1) ? pity.rareTier : 1
    this.admit(FINE)
    this.flight = { kind: 'call', party, before: state }
    this.director.call(party)
    const { data, error } = await this.store.dispatch(api.endpoints.draw.initiate({ currentEncounterId: state.encounter?.id ?? null, party }, { track: false }))
    if (!data) return this.stumble(error)
    await pictures(data.guests)
    this.flight = null
    if (this.open) this.director.reveal(data.guests, lowest)
  }

  offer = async (guest: EncounterView, charm: Charm) => {
    if (!this.free) return
    this.admit(FINE)
    this.flight = { kind: 'offer', guest, charm }
    // An earlier charm whose answer never came keeps its place
    const earlier = openOffer()
    const unheard = earlier?.guest.id === guest.id && earlier.guest.failedThrows === guest.failedThrows
    if (!unheard) markOffer({ guest, charm })
    this.director.offer(guest, charm)
    const { data: result, error } = await this.store.dispatch(api.endpoints.throwCharm.initiate({ encounterId: guest.id, charm, failedThrows: guest.failedThrows }, { track: false }))
    if (!result) {
      // Turned down, so nothing was spent
      if (isConflict(error) && !unheard) markOffer(null)
      return this.stumble(error)
    }
    this.flight = null
    this.untold = { guest, charm, result }
    if (this.open) this.tell(this.untold)
  }
}

const visits = new WeakMap<AppStore, { owner: string; visit: Visit }>()

// One for each player on this page, a new one after another sign in
export function visitOf(store: AppStore): Visit {
  const owner = api.endpoints.getPlayer.select()(store.getState()).data?.id ?? ''
  const known = visits.get(store)
  if (known?.owner === owner) return known.visit
  known?.visit.leave()
  const visit = new Visit(store)
  visits.set(store, { owner, visit })
  return visit
}
