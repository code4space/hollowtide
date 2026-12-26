import type { ComponentType, CSSProperties } from 'react'
import type { BattleEvent, BattleView, BossMark, BossPhase, SleeperId, UnitView } from '@hollowtide/contracts'
import type { SoundName, TrackName } from '../../../audio/AudioManager'
import type { Call } from '../../../audio/names'
import type { SleeperSign } from '../../../lib/art'
import type { Beat, Frame } from '../frame'
import type { Places } from '../stage/layout'

export type Point = [x: number, y: number]
export interface SheetFacts {
  width: number
  height: number
  centerX: number
  baseline: number
  columns: number
  // Named spots of every frame
  frames: Record<string, Record<string, Point>>
  // Frames with a layer before whoever is held
  front: string[]
}
export type SheetBook = Record<string, SheetFacts>

// Frames one after another, the last one stays if it plays once
export interface Pose { steps: readonly string[]; ms: number; once?: true }

export interface Look {
  battle: BattleView
  unit: UnitView
  phase: BossPhase
  wide: boolean
  // Back in its sleep, for good
  asleep: boolean
}
// Stands where one of the team stands, and before them, or a little beside
export interface Around { around: string; by?: Point }
// Everything in creature pixels, seen from the feet of the lead
export interface Giant {
  kind: 'giant'
  // Name in sheets.json
  sheet: (look: Look) => string
  poses: Record<string, Pose>
  // Pose between two blows
  rest: (look: Look) => string
  // Feet, for the lead from its usual spot
  at: (look: Look) => Point | Around
  // What a finger can press, from its own feet
  box: readonly [x: number, y: number, w: number, h: number]
  // Where it leaves the ground, beside its feet
  root?: number
  // Hides where it leaves the ground
  foot?: Prop
  eyes?: Eyes
  lights?: Lights
  // Called and broken in the middle of a fight. Its own pose first, then one for the lead
  visits?: { comes: Step; falls: Step }
  overlay?: Overlay
}
// Somebody in the ordinary size, drawn from the ordinary sheets
export interface StandIn { kind: 'standin'; at: Giant['at'] }
export type Figure = Giant | StandIn

// Pupils are drawn while it runs, so it can look at somebody
export interface Eyes {
  // Half of the slit, in pixels
  slit: (look: Look) => Point
  // How far they wander
  roam: number
  isLit: (r: number, g: number, b: number) => boolean
  color: string
  // Catches the light, up on the left
  glint?: string
}

// Painted onto its glass while they burn, so whatever is before them stays before them
export interface Lights {
  // Named spots, by the pose and how long it has lasted
  lit: (look: Look, pose: string, ms: number) => readonly string[]
  // Of the glass, and of the shine on everything near it
  radius: number
  reach: number
  isGlass: (r: number, g: number, b: number) => boolean
  // From the heart outwards, the last one is the shine
  colors: readonly string[]
}

// Drawn into every picture while it runs, such as hands on a dial
export interface Overlay {
  state: (look: Look, frame?: Frame) => string
  // A new picture whenever this changes
  step: (now: OverlayNow) => string
  draw: (context: CanvasRenderingContext2D, spots: Record<string, Point>, now: OverlayNow) => void
}
// The state it is in, the one before, and for how long. Forever with reduced motion
export interface OverlayNow { state: string; before: string | null; ms: number }

export interface Prop { picture: (phase: BossPhase) => string; at: Point; w: number; h: number }
export interface Layer {
  picture: string
  // Left edge from the left or right of the screen, or from the lead
  from: 'left' | 'right' | 'middle' | 'lead'
  x?: number
  y: number
  w: number
  h: number
  // 0 stays, 1 moves with the ground
  drift: number
  before?: true
  className?: string
  style?: CSSProperties
}
export interface SceneArt {
  // Line in the picture the lead stands on
  feet: number
  // Its ground is level with those feet, however much stands above the stage
  level?: true
  layers: (phase: BossPhase, battle?: BattleView) => Layer[]
  // Fills whatever is below
  floor: (phase: BossPhase) => string
  // Fills whatever is above. With it the picture stays under its feet on phones as well
  sky?: (phase: BossPhase) => string
}

// Poses while it winds up, strikes and holds, and how long the first two take
export interface MoveStaging {
  poses: readonly [ready: string, strike: string, impact: string]
  ms: readonly [ready: number, strike: number]
  // The lead looks on, or joins in
  lead?: readonly [ready: string, strike: string, impact: string]
  // In place of the usual ones. The strike stays silent when it is answered
  sounds?: { ready?: SoundName; strike?: SoundName }
}

// One step of a moment
export interface Step {
  // By figure, the lead first. An empty one stays as it is
  poses: readonly string[]
  ms: number
  sound?: SoundName
  // The lead's own voice
  cry?: Call
  shake?: 'small' | 'big'
  zoom?: number
  // Its name comes up
  card?: true
}
export interface Moments {
  // The first step is how the team finds it
  entrance: readonly Step[]
  // For those who know it already
  greeting: readonly Step[]
  phases: Partial<Record<BossPhase, readonly [gathers: Step, turns: Step]>>
  // By move, for an answer that is worth a scene. The words come with the last step
  answered?: Partial<Record<string, readonly Step[]>>
  end: readonly [sinks: Step, sleeps: Step]
  // The team is down
  gloats: Step
}

export interface TellArt {
  picture: SleeperSign
  // While it is raised, and when it comes to nothing
  sound?: SoundName
  answered?: SoundName
  // Answered step by step, in place of one beat
  bursts?: readonly Step[]
  // Beside "Guard" in the deck
  guards?: true
}

// What the stage knows of a held friend
export interface Hold { unit: string; by: string; spot: string }

export interface PropsOnStage {
  battle: BattleView
  frame?: Frame
  places: Places
  scale: number
  wide: boolean
  still: boolean
}

// One event on its way to the stage
export interface Moment { beat: Beat; event: BattleEvent; later: BattleEvent[]; before: BattleView; after: BattleView }

export interface SleeperShow {
  id: SleeperId
  // Three layers, one more with each phase
  track: TrackName
  sheets: SheetBook
  // The lead first, then its parts in the order of the server
  figures: readonly Figure[]
  // Of the lead: share of the width, then pixels above the lower edge on wide stages,
  // or below the heads of the team on narrow ones, where its face needs so much room above its feet
  // and the stage has to hold so much of its width
  stands: { wide: { share: number; lift: number }; narrow: { share: number; sink: number; face: number; span?: number } }
  scene: SceneArt
  moves: Record<string, MoveStaging>
  tells: Record<string, TellArt>
  moments: Moments
  holds?: (battle: BattleView) => Hold | null
  // What the stage may show before the server has counted it up
  follows?: (battle: BattleView, event: BattleEvent) => BattleView
  Props?: ComponentType<PropsOnStage>
  // When its own rule or its marks change
  hears?: (before: BattleView, after: BattleView) => SoundName | undefined
  // Marks its props draw themselves, so no sign hangs there
  draws?: readonly BossMark['icon'][]
  // Its own beats for an event, null leaves it to the usual ones
  beats?: (moment: Moment) => Frame[] | null
  // Goes over a whole step, for what no event says
  retell?: (frames: Frame[], final: BattleView) => Frame[]
  // The song stops for as long as this holds
  hushed?: (battle: BattleView) => boolean
}
