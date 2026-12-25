import type { Charm, EncounterView, ThrowResult, Tier } from '@hollowtide/contracts'
import type { JingleName, PlayOptions, SoundName, Voice } from '../../../audio/AudioManager'
import { CALL_CUES, joinedCues, offerCues, REFUSED_CUES, revealCues, welcomeOf, type Cue } from './cues'
import { freeAt, scriptFor, skipFrom, stageAt, type Script, type Stage } from './script'
import { ANSWER, beatAt, cheerFor, throwFor, type Throw } from './throwing'

export type Act =
  | { kind: 'rest' }
  | { kind: 'call'; party: boolean }
  | { kind: 'reveal'; script: Script; cast: readonly EncounterView[] }
  | { kind: 'offer'; guest: EncounterView; charm: Charm; plan: Throw }
  | { kind: 'answer'; guest: EncounterView; charm: Charm; result: ThrowResult }

export interface Snapshot {
  act: Act
  stage: Stage | null
  beat: number
  // A tap may cut this short
  skippable: boolean
  // Free for the next search or charm
  ready: boolean
  // The server takes its time
  late: boolean
  // A new friend has not left yet
  cheering: boolean
  // Who came with the last search, once they have been named
  arrived: readonly EncounterView[]
}
export interface Sounds {
  play: (name: SoundName, options?: PlayOptions) => Voice
  jingle: (name: JingleName) => Voice
  hush: (level: number, seconds?: number) => void
}

const REST: Act = { kind: 'rest' }
const NOBODY: readonly EncounterView[] = []
// Long enough for the last guest to leave
const SHORTEST_CALL = 0.44
const LATE = 3
// A hasty tap must not hit what comes next
const ARMED = 0.4
const REPOSE = 0.4
// Whoever keeps tapping waits a little longer, but not forever
const FIDGETS = 1.6
// A tab that slept goes on where it was
const LONGEST_STEP = 0.1

const newsOf = ({ duplicate }: ThrowResult) => (!duplicate ? 'new' : duplicate.starGained ? 'star' : 'shards')
const same = (a: Snapshot, b: Snapshot) => (Object.keys(a) as (keyof Snapshot)[]).every((key) => a[key] === b[key])

// One clock for the picture, the sounds and the words
export class Director {
  act: Act = REST
  // Seconds inside the act
  t = 0
  private snapshot: Snapshot = { act: REST, stage: null, beat: 0, skippable: false, ready: true, late: false, cheering: false, arrived: NOBODY }
  private readonly listeners = new Set<() => void>()
  private cues: readonly Cue[] = []
  private voices: Voice[] = []
  private theme: Voice | null = null
  private next: Act | null = null
  private handle = 0
  // Seconds since the act began or was skipped
  private lived = 0
  private reposed = REPOSE
  private fidgeted = 0
  private told = false
  private arrived = NOBODY

  constructor(private readonly sounds: Sounds, private readonly calm: () => boolean, private readonly onTold: (act: Act) => void = () => undefined) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  getSnapshot = () => this.snapshot

  private get playing() {
    const { act, t } = this
    return act.kind === 'call' || act.kind === 'offer' || (act.kind === 'reveal' && t < freeAt(act.script))
  }

  call(party: boolean) {
    this.enter({ kind: 'call', party }, CALL_CUES)
  }
  offer(guest: EncounterView, charm: Charm) {
    const { species: { tier }, chances, failedThrows } = guest
    const plan = throwFor({ tier, chance: chances[charm], refusals: failedThrows })
    this.enter({ kind: 'offer', guest, charm, plan }, offerCues(plan))
  }

  // Follows as soon as the act before it has been told
  reveal(cast: readonly EncounterView[], lowest?: Tier) {
    this.follow({ kind: 'reveal', cast, script: scriptFor(cast.map(({ id, species: { tier }, meeting }) => ({ id, tier, fresh: meeting === 'new' })), lowest) })
  }
  answer(guest: EncounterView, charm: Charm, result: ThrowResult) {
    this.follow({ kind: 'answer', guest, charm, result })
  }

  private follow(act: Act) {
    this.next = act
    this.tick(0)
  }

  skip() {
    const { act } = this
    if (!this.snapshot.skippable) return
    if (act.kind === 'offer') this.jump(act.plan.end)
    if (act.kind === 'reveal') this.jump(skipFrom(act.script, this.t))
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
    this.next = null
    this.sounds.hush(1)
    this.reposed = REPOSE
    this.silence()
    this.enter(REST, [])
  }

  private begin(act: Act) {
    if (act.kind === 'answer') return this.enter(act, act.result.caught ? joinedCues(newsOf(act.result), act.guest.species) : REFUSED_CUES)
    if (act.kind !== 'reveal') return
    this.enter(act, revealCues(act.script, act.cast))
    if (this.calm()) this.jump(act.script.end)
  }

  private enter(act: Act, cues: readonly Cue[]) {
    // A theme rings on when nothing follows
    if (act !== REST) this.silence()
    Object.assign(this, { act, cues, t: 0, lived: 0, told: false })
    if (this.playing) this.reposed = this.fidgeted = 0
    if (act !== REST) this.arrived = NOBODY
    if (act.kind === 'answer') this.onTold(act)
    this.sound(-1, 0)
    this.publish()
    this.run()
  }

  // Over whatever lies between, but nobody lands in silence
  private jump(to: number) {
    const { act } = this
    if (to <= this.t) return
    const welcomed = this.theme !== null || (act.kind === 'reveal' && this.t >= act.script.entrances.at(-1)!.land)
    this.hushVoices()
    const over = act.kind === 'reveal' && to >= act.script.end
    if (act.kind === 'reveal' && over && !welcomed) this.ring(welcomeOf(act.script.grade))
    // A theme that would have begun by then begins now
    if (!over) for (const cue of this.cues) if ('jingle' in cue && cue.at > this.t && cue.at <= to) this.ring(cue)
    if (over) this.sounds.hush(1, 1.5)
    this.t = to
    this.lived = 0
    this.tick(0)
  }

  tick(dt: number) {
    const from = this.t
    this.t += dt
    this.lived += dt
    if (!this.playing) this.reposed += dt
    this.sound(from, this.t)
    const { act, t, next } = this
    if (act.kind === 'reveal' && t >= act.script.named && !this.told) {
      this.told = true
      this.arrived = act.cast
      this.onTold(act)
    }
    const told = act.kind === 'call' ? t >= SHORTEST_CALL : act.kind === 'offer' ? t >= act.plan.end : true
    if (next && (told || this.calm())) {
      this.next = null
      return this.begin(next)
    }
    if (act.kind === 'reveal' && t >= act.script.end) return this.enter(REST, [])
    this.publish()
    if (!this.playing && this.reposed >= REPOSE && (act.kind === 'rest' || (act.kind === 'answer' && t >= ANSWER))) this.stop()
  }

  private sound(from: number, to: number) {
    for (const cue of this.cues) if (cue.at > from && cue.at <= to) this.ring(cue)
  }
  private ring(cue: Cue) {
    if ('hush' in cue) return this.sounds.hush(cue.hush, cue.seconds)
    const voice = 'jingle' in cue ? this.sounds.jingle(cue.jingle) : this.sounds.play(cue.sound, { pitch: cue.pitch, level: cue.level })
    // These stop when the player leaves
    if ('jingle' in cue) this.theme = voice
    else if (cue.long) this.voices.push(voice)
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
    const { act, t, lived, playing } = this
    const snapshot: Snapshot = {
      act,
      stage: act.kind === 'reveal' ? stageAt(act.script, t) : null,
      beat: act.kind === 'offer' ? beatAt(act.plan, t) : 0,
      skippable: playing && act.kind !== 'call' && lived >= ARMED && !(act.kind === 'offer' && t >= act.plan.end),
      ready: !playing && this.reposed >= REPOSE,
      late: (act.kind === 'call' || act.kind === 'offer') && lived >= LATE,
      cheering: act.kind === 'answer' && act.result.caught && !this.calm() && t < cheerFor(act.guest.species.tier),
      arrived: this.arrived,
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
