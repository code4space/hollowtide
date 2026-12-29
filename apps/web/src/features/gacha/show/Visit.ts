import type { Charm, EncounterView, GachaState, Press, ShadowView, Tier } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { isConflict } from '../../../api/errors'
import type { AppStore } from '../../../app/store'
import { audio } from '../../../audio/AudioManager'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import { loadCreature } from '../../../stage/creature'
import { roughChance } from '../chance'
import { Director, type Act, type Heard } from './Director'
import { markOffer, markSeen, openOffer, wasSeen, type Offered } from './memory'

type Flight = { kind: 'call'; lure: Charm | null; before: GachaState } | { kind: 'bait'; guest: EncounterView; charm: Charm } | { kind: 'offer'; steady: boolean; offered: Offered } | { kind: 'shadow' }
interface Untold { offered: Offered; result: Heard }
// Checking means the server is asked again what really happened
export interface Trouble {
  error: unknown
  checking: boolean
  // Touches that never arrived can be sent once more
  unheard: boolean
  // One of two shadows was called, and is on its way up
  rising: boolean
}

const FINE: Trouble = { error: null, checking: false, unheard: false, rising: false }
// Two shadows rise after the light has gone down
const DESCENT = 1400
// Slow pictures never hold up the guest for long
const PATIENCE = 2500
const pictureOf = ({ species }: EncounterView) => Promise.race([loadCreature(species.sprite).catch(() => undefined), wait(PATIENCE)])
// The server said no, so nothing was decided
const isRefused = (error: unknown) => {
  const status = (error as { status?: unknown } | undefined)?.status
  return typeof status === 'number' && status >= 400 && status < 500
}
const isSame = (a: EncounterView, b: EncounterView) => a.id === b.id && a.refusals === b.refusals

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
    if (flight.kind === 'call') this.director.call(flight.lure, flight.before.place)
    else if (flight.kind === 'bait') this.director.bait(flight.guest, flight.charm)
    else if (flight.kind === 'offer') this.ponder(flight.offered, flight.steady)
  }
  private ponder({ guest, charm, touches }: Offered, steady: boolean) {
    this.director.decide(guest, charm, { steady, chance: roughChance(guest, charm, touches) })
  }

  // Tells what the player has not seen yet, after a reload or a lost answer
  private async catchUp({ encounter }: GachaState, error: unknown = null) {
    const offered = openOffer()
    if (offered) this.admit({ ...FINE, error, checking: true })
    if (offered && encounter?.approach && isSame(offered.guest, encounter)) return this.sendAgain(error)
    const told = (offered !== null && (await this.recall(offered, encounter))) || this.introduce(encounter)
    this.admit(told ? FINE : { ...FINE, error })
  }

  // It never got there. After a reload nobody has to ask for it
  private sendAgain(error: unknown) {
    this.admit({ ...FINE, error, unheard: error !== null })
    if (error === null && this.open) void this.retry()
  }

  private introduce(guest: EncounterView | null) {
    if (!this.open || !guest || wasSeen(guest)) return false
    this.director.reveal(guest)
    return true
  }

  // The mark stays until the player has heard the answer
  private async recall(offered: Offered, now: EncounterView | null) {
    const { guest, charm } = offered
    const here = now?.id === guest.id
    const fate = here ? 'here' : await this.fateOf(guest.id)
    const { state } = this
    if (fate === undefined || !this.open || !state) return false
    if (here ? now.refusals === guest.refusals : fate !== 'joined' && fate !== 'escaped') {
      markOffer(null)
      return false
    }
    this.director.answer(guest, charm, { caught: fate === 'joined', escaped: fate === 'escaped', chance: null, touches: [], quality: 0, mended: null, creature: null, duplicate: null, consolation: {}, state })
    return true
  }

  // Undefined when nobody could say
  private async fateOf(guest: string) {
    const { data, isSuccess } = await this.store.dispatch(api.endpoints.getVisitors.initiate(1, { forceRefetch: true, subscribe: false }))
    return isSuccess ? (data.visitors.find(({ id }) => id === guest)?.fate ?? null) : undefined
  }

  private tell({ offered: { guest, charm }, result }: Untold) {
    this.director.answer(guest, charm, result)
  }
  // Only now the player knows
  private heard(act: Act) {
    if (act.kind === 'reveal') markSeen(act.guest)
    if (act.kind !== 'answer') return
    this.untold = null
    markOffer(null)
    this.store.dispatch(api.util.invalidateTags(['Player', 'Roster', 'Creature']))
  }

  // The answer is lost, not always what it was about
  private async stumble(error: unknown, searched = false) {
    this.flight = null
    this.director.leave()
    this.admit({ ...FINE, error, checking: true })
    // A failed check still carries the old data
    const { data, isSuccess } = await this.store.dispatch(api.endpoints.getGacha.initiate(undefined, { forceRefetch: true, subscribe: false }))
    // The search did arrive, the shadows tell it
    if (isSuccess && searched && data.shadows) this.admit(FINE)
    else if (isSuccess) await this.catchUp(data, error)
    else this.admit({ ...FINE, error, unheard: openOffer() !== null })
  }

  private get free() {
    return !this.flight && !this.trouble.checking && this.director.getSnapshot().ready
  }

  search = async (lure: Charm | null = null) => {
    const { state } = this
    if (!state || !this.free || state.encounter?.approach || state.shadows) return
    const lowest: Tier = state.pity.chance >= 100 && !state.waiting ? state.pity.rareTier : 1
    this.admit(FINE)
    this.flight = { kind: 'call', lure, before: state }
    this.director.call(lure, state.place)
    const { data, error } = await this.store.dispatch(api.endpoints.draw.initiate({ currentEncounterId: state.encounter?.id ?? null, ...(lure && { lure }) }, { track: false }))
    if (!data) return this.stumble(error, true)
    await (data.encounter ? pictureOf(data.encounter) : wait(prefersReducedMotion() ? 0 : DESCENT))
    this.flight = null
    if (!this.open) return
    if (data.encounter) this.director.reveal(data.encounter, lowest)
    // Nobody came up yet, two of them are waiting
    else this.director.leave()
  }

  // One of the two rises, the other one turns away
  callShadow = async (index: ShadowView['index']) => {
    if (!this.state?.shadows || !this.free) return
    this.admit({ ...FINE, rising: true })
    this.flight = { kind: 'shadow' }
    const { data, error } = await this.store.dispatch(api.endpoints.callShadow.initiate({ index }, { track: false }))
    if (!data?.encounter) return this.stumble(error)
    await pictureOf(data.encounter)
    this.flight = null
    if (this.open) this.director.reveal(data.encounter)
    this.admit(FINE)
  }

  // Somebody the first mate stopped for comes in like everybody else
  welcome = async () => {
    const guest = this.state?.encounter
    if (!guest) return
    await pictureOf(guest)
    this.introduce(guest)
  }

  // Somebody of an old party may stand there already
  next = () => {
    this.director.dismiss()
    this.introduce(this.state?.encounter ?? null)
  }

  // Null once something went wrong, and somebody looks into it
  private async layBait(guest: EncounterView, charm: Charm): Promise<EncounterView | null> {
    this.admit(FINE)
    this.flight = { kind: 'bait', guest, charm }
    this.director.bait(guest, charm)
    const { data, error } = await this.store.dispatch(api.endpoints.approach.initiate({ encounterId: guest.id, charm, refusals: guest.refusals }, { track: false }))
    if (!data?.encounter) {
      await this.stumble(error)
      return null
    }
    this.flight = null
    return data.encounter
  }

  // By hand, ring by ring
  begin = async (guest: EncounterView, charm: Charm) => {
    if (!this.free) return
    if (charm === 'moon') return this.entrust(guest, charm)
    const waiting = guest.approach ? guest : await this.layBait(guest, charm)
    if (waiting?.approach && this.open) this.director.approach(waiting, waiting.approach.charm)
  }

  // The lead Familiar does it, or a charm nobody refuses
  entrust = async (guest: EncounterView, charm: Charm) => {
    if (!this.free) return
    const waiting = guest.approach ? guest : await this.layBait(guest, charm)
    if (!waiting?.approach) return
    const laid = waiting.approach.charm
    await this.ask({ guest: waiting, charm: laid, touches: laid === 'moon' ? [] : null }, true)
  }

  // Whoever leaves now finds these touches sent
  seal = (touches: Press[]) => {
    const { act } = this.director
    if (act.kind === 'approach') markOffer({ guest: act.guest, charm: act.charm, touches })
  }
  finish = (touches: Press[]) => {
    const { act } = this.director
    return act.kind === 'approach' ? this.ask({ guest: act.guest, charm: act.charm, touches }) : undefined
  }

  // Sends the touches nobody has answered
  retry = async () => {
    const offered = openOffer()
    if (offered && this.free) await this.ask(offered)
  }

  private async ask(offered: Offered, steady = false) {
    const { guest, touches } = offered
    const earlier = openOffer()
    const again = earlier !== null && isSame(earlier.guest, guest)
    this.admit(FINE)
    this.flight = { kind: 'offer', steady, offered }
    markOffer(offered)
    if (this.open) this.ponder(offered, steady)
    const { data: result, error } = await this.store.dispatch(api.endpoints.offer.initiate({ encounterId: guest.id, refusals: guest.refusals, touches }, { track: false }))
    if (!result) {
      // A second try may only learn that the first one arrived
      if (isRefused(error) && !(again && isConflict(error))) markOffer(null)
      return this.stumble(error)
    }
    this.flight = null
    this.untold = { offered, result }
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
