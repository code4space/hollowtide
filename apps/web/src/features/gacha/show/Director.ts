import type { Charm, EncounterView, OfferResult, PlaceId, Tier, Touch } from '@hollowtide/contracts'
import type { JingleName, PlayOptions, SoundName, Voice } from '../../../audio/AudioManager'
import { joinScriptFor, type JoinScript } from '../join/joinScript'
import { wordsAfter } from '../join/partScript'
import { answerCues, BAIT_CUES, callCues, decideCues, joinWelcomeOf, revealCues, welcomeOf, type Cue } from './cues'
import { beatAt, LAID, planFor, SCATTERED, type Plan } from './deciding'
import { freeAt, gradeOf, scriptFor, skipFrom, stageAt, type Script, type Stage } from './script'

// Nobody knows the chance any more once an answer was lost
export type Heard = Omit<OfferResult, 'chance'> & { chance: number | null }

export type Act =
  | { kind: 'rest' }
  | { kind: 'call'; lure: Charm | null }
  | { kind: 'reveal'; script: Script; guest: EncounterView }
  // The bait flies, then everybody waits for the rings
  | { kind: 'bait'; guest: EncounterView; charm: Charm }
  | { kind: 'approach'; guest: EncounterView; charm: Charm }
  | { kind: 'decide'; guest: EncounterView; charm: Charm; plan: Plan }
  // Whoever joins gets a scene of its own
  | { kind: 'answer'; guest: EncounterView; charm: Charm; result: Heard; join: JoinScript | null }

export interface Snapshot {
  act: Act
  stage: Stage | null
  beat: number
  // How the approach has gone so far
  verdicts: readonly Touch[]
  // A tap may cut this short
  skippable: boolean
  // Free for the next search or bait
  ready: boolean
  // The server takes its time
  late: boolean
  // The scene is over, and the answer may be read
  told: boolean
  // Who came with the last search, once it has been named
  arrived: EncounterView | null
}
export interface Sounds {
  play: (name: SoundName, options?: PlayOptions) => Voice
  jingle: (name: JingleName) => Voice
  hush: (level: number, seconds?: number) => void
}

const REST: Act = { kind: 'rest' }
const NOTHING: readonly Touch[] = []
// Long enough for the last guest to leave
const SHORTEST_CALL = 0.44
const LATE = 3
// The server had all the time of its thoughts already
const LATE_ANSWER = 1.2
// A hasty tap must not hit what comes next
const ARMED = 0.4
const REPOSE = 0.4
// Seconds in which everything fades behind whoever leaves
const LEAVES = 0.25
const QUIET = 5
// Whoever keeps tapping waits a little longer, but not forever
const FIDGETS = 1.6
// A tab that slept goes on where it was
const LONGEST_STEP = 0.1

const same = (a: Snapshot, b: Snapshot) => (Object.keys(a) as (keyof Snapshot)[]).every((key) => a[key] === b[key])

// When the next act may take over
function toldAt(act: Act): number {
  if (act.kind === 'call') return act.lure ? SCATTERED : SHORTEST_CALL
  if (act.kind === 'bait') return LAID
  return act.kind === 'decide' ? act.plan.end : 0
}
type Answer = Extract<Act, { kind: 'answer' }>
// Seconds of the scene that belongs to an answer
export const sceneOf = ({ join, result, guest }: Answer) => join?.plate ?? (result.escaped ? wordsAfter(guest.nature) : 0)
// From then on nothing new happens
export const quietAt = ({ join }: Answer) => join?.end ?? QUIET

// One clock for the picture, the sounds and the words
export class Director {
  act: Act = REST
  // Seconds inside the act
  t = 0
  verdicts = NOTHING
  private snapshot: Snapshot = { act: REST, stage: null, beat: 0, verdicts: NOTHING, skippable: false, ready: true, late: false, told: false, arrived: null }
  private readonly listeners = new Set<() => void>()
  private cues: readonly Cue[] = []
  private voices: Voice[] = []
  // Short ones, that only end early when somebody leaves
  private shots: Voice[] = []
  private theme: Voice | null = null
  private queue: Act[] = []
  private handle = 0
  // Seconds since the act began or was skipped
  private lived = 0
  private reposed = REPOSE
  private fidgeted = 0
  private told = false
  private arrived: EncounterView | null = null

  constructor(private readonly sounds: Sounds, private readonly calm: () => boolean, private readonly onTold: (act: Act) => void = () => undefined) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  getSnapshot = () => this.snapshot

  private get playing() {
    const { act, t } = this
    if (act.kind === 'answer') return t < sceneOf(act)
    return act.kind === 'reveal' ? t < freeAt(act.script) : act.kind !== 'rest'
  }

  call(lure: Charm | null, place: PlaceId = 'glade') {
    this.enter({ kind: 'call', lure }, callCues(lure, place))
  }
  bait(guest: EncounterView, charm: Charm) {
    this.enter({ kind: 'bait', guest, charm }, BAIT_CUES)
  }

  // These follow as soon as the act before them has been told
  reveal(guest: EncounterView, lowest?: Tier) {
    this.follow({ kind: 'reveal', guest, script: scriptFor({ tier: guest.species.tier, fresh: guest.meeting === 'new', grown: guest.grown !== null }, lowest) })
  }
  approach(guest: EncounterView, charm: Charm) {
    this.follow({ kind: 'approach', guest, charm })
  }
  // Chance is what the player could tell from the rings
  decide(guest: EncounterView, charm: Charm, { steady = false, chance }: { steady?: boolean; chance?: number } = {}) {
    const { species: { tier }, meeting, id, refusals } = guest
    this.follow({ kind: 'decide', guest, charm, plan: planFor({ tier, sure: charm === 'moon', steady, known: meeting !== 'new', chance, seed: `${id} ${refusals}` }) })
  }
  answer(guest: EncounterView, charm: Charm, result: Heard) {
    this.follow({ kind: 'answer', guest, charm, result, join: result.caught ? joinScriptFor(guest.species.tier, guest.meeting !== 'crew') : null })
  }

  private follow(act: Act) {
    this.queue.push(act)
    this.tick(0)
  }

  // What came of the rings up to now
  heed = (verdicts: readonly Touch[]) => {
    this.verdicts = verdicts
    this.publish()
  }

  skip() {
    const { act } = this
    if (!this.snapshot.skippable) return
    if (act.kind === 'decide') this.jump(act.plan.end)
    if (act.kind === 'reveal') this.jump(skipFrom(act.script, this.t))
    if (act.kind === 'answer') this.jump(sceneOf(act))
  }

  // A tap that nobody was ready for
  fidget = () => {
    if (this.playing || this.reposed >= REPOSE || this.fidgeted + this.reposed > FIDGETS) return
    this.fidgeted += this.reposed
    this.reposed = 0
  }

  // The answer has been read
  dismiss = () => {
    if (this.act.kind === 'answer') this.enter(REST, [])
  }

  // Everything stops at once, whoever is here just stands there
  leave = () => {
    this.queue = []
    this.sounds.hush(1)
    this.reposed = REPOSE
    this.silence()
    for (const voice of this.shots) voice.stop(LEAVES)
    this.enter(REST, [])
  }

  private begin(act: Act) {
    if (act.kind === 'answer') {
      this.enter(act, answerCues(act))
      if (this.calm()) this.jump(sceneOf(act))
      return
    }
    if (act.kind === 'decide') return this.enter(act, decideCues(act.plan, gradeOf(act.guest.species.tier)))
    if (act.kind !== 'reveal') return this.enter(act, [])
    this.enter(act, revealCues(act.script, act.guest))
    if (this.calm()) this.jump(act.script.end)
  }

  private enter(act: Act, cues: readonly Cue[]) {
    // A theme rings on when nothing follows
    if (act !== REST) {
      this.silence()
      this.shots = []
    }
    // The mood of the approach lasts until the answer
    if (act.kind !== 'decide' && act.kind !== 'answer') this.verdicts = NOTHING
    Object.assign(this, { act, cues, t: 0, lived: 0, told: false })
    if (this.playing) this.reposed = this.fidgeted = 0
    if (act !== REST) this.arrived = null
    if (act.kind === 'answer') this.onTold(act)
    this.sound(-1, 0)
    this.publish()
    this.run()
  }

  // Over whatever lies between, but nobody lands in silence
  private jump(to: number) {
    const { act, welcome } = this
    if (to <= this.t) return
    this.hushVoices()
    const over = act.kind === 'answer' || (act.kind === 'reveal' && to >= act.script.end)
    if (over && welcome) this.ring(welcome)
    // A theme that would have begun by then begins now
    if (!over) for (const cue of this.cues) if ('jingle' in cue && cue.at > this.t && cue.at <= to) this.ring(cue)
    if (over) this.sounds.hush(1, 1.5)
    this.t = to
    this.lived = 0
    this.tick(0)
  }

  // What somebody new has not been greeted with yet
  private get welcome(): Cue | null {
    const { act, t, theme } = this
    if (theme) return null
    if (act.kind === 'reveal') return t < act.script.entrance.land ? welcomeOf(act.script.grade) : null
    return act.kind === 'answer' && act.join && t < act.join.reveal ? joinWelcomeOf(act.join) : null
  }

  tick(dt: number) {
    const from = this.t
    this.t += dt
    this.lived += dt
    if (!this.playing) this.reposed += dt
    this.sound(from, this.t)
    const { act, t } = this
    if (act.kind === 'reveal' && t >= act.script.named && !this.told) {
      this.told = true
      this.arrived = act.guest
      this.onTold(act)
    }
    if (this.queue.length && (t >= toldAt(act) || this.calm())) return this.begin(this.queue.shift()!)
    if (act.kind === 'reveal' && t >= act.script.end) return this.enter(REST, [])
    this.publish()
    if (!this.playing && this.reposed >= REPOSE && (act.kind === 'rest' || (act.kind === 'answer' && t >= quietAt(act)))) this.stop()
  }

  private sound(from: number, to: number) {
    for (const cue of this.cues) if (cue.at > from && cue.at <= to) this.ring(cue)
  }
  private ring(cue: Cue) {
    if ('hush' in cue) return this.sounds.hush(cue.hush, cue.seconds)
    const voice = 'jingle' in cue ? this.sounds.jingle(cue.jingle) : this.sounds.play(cue.sound, { pitch: cue.pitch, level: cue.level })
    // These stop when the player leaves
    if ('jingle' in cue) this.theme = voice
    else (cue.long ? this.voices : this.shots).push(voice)
  }
  private hushVoices() {
    for (const voice of this.voices) voice.stop(0.12)
    this.voices = []
  }
  private silence() {
    this.hushVoices()
    this.theme?.stop(0.12)
    this.theme = null
  }

  private publish() {
    const { act, t, lived, playing, verdicts, arrived } = this
    const snapshot: Snapshot = {
      act, verdicts, arrived,
      stage: act.kind === 'reveal' ? stageAt(act.script, t) : null,
      beat: act.kind === 'decide' ? beatAt(act.plan, t) : 0,
      skippable: lived >= ARMED && (((act.kind === 'reveal' || act.kind === 'answer') && playing) || (act.kind === 'decide' && t < act.plan.end)),
      ready: !playing && this.reposed >= REPOSE,
      late: act.kind === 'decide' ? t >= act.plan.end + LATE_ANSWER : ['call', 'bait'].includes(act.kind) && lived >= LATE,
      told: act.kind === 'answer' && !playing,
    }
    if (same(snapshot, this.snapshot)) return
    this.snapshot = snapshot
    for (const listener of this.listeners) listener()
  }

  private run() {
    if (this.handle) return
    let last = performance.now()
    const frame = (now: number) => {
      this.handle = requestAnimationFrame(frame)
      const passed = Math.min(LONGEST_STEP, Math.max(0, now - last) / 1000)
      last = now
      this.tick(passed)
    }
    this.handle = requestAnimationFrame(frame)
  }
  private stop() {
    cancelAnimationFrame(this.handle)
    this.handle = 0
  }
}
