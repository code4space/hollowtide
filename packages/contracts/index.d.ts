// What the server and the browser say to each other. Types only.

export type Element = 'tide' | 'ember' | 'bloom' | 'gale' | 'stone' | 'spark' | 'frost' | 'venom' | 'gloom' | 'lumen';
export type Role = 'Tanker' | 'Combat' | 'Support';
export type Tier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Charm = 'reed' | 'shell' | 'pearl' | 'moon';
// One for each island, spent on some evolutions
export type Keepsake = 'bell' | 'wick' | 'glass' | 'feather' | 'drop';
// One food for each taste
export type Food = 'plum' | 'kelp' | 'nut' | 'root' | 'mint';
export type Taste = 'sweet' | 'salty' | 'spicy' | 'bitter' | 'fresh';
export type Gift = 'ribbon' | 'marble' | 'whistle' | 'pebble' | 'posy';
export type Treat = Food | Gift;
// Read for experience, from thin to thick
export type Book = 'notes' | 'log' | 'memoir';
// Amber is spent on great evolutions
export type Resource = Charm | 'draw' | 'dust' | 'shard' | 'amber' | Keepsake | Treat | Book;
export type Balances = Record<Resource, number>;
export type StatusKind = 'burn' | 'poison' | 'chill' | 'shock' | 'sleep';
export type ConditionId =
  | 'atkUp' | 'atkDown' | 'defUp' | 'defDown' | 'spdUp' | 'spdDown'
  | 'regen' | 'thorns' | 'cinders' | 'static' | 'cloak' | 'toxin' | 'glare' | 'marked'
  | 'evasion' | 'guarded' | 'mirror' | 'counter' | 'seeded' | 'fuse' | 'muffled' | 'withered' | 'linked'
  | 'heartstring' | 'smitten' | 'threads' | 'glass' | 'rolling' | 'echoes' | 'lit' | 'storm' | 'tipped' | 'pressed' | 'braced' | 'held'
  | 'rise' | 'clover' | 'tucked' | 'tune' | 'battery' | 'closed';
export type WeatherId = 'springTide' | 'kilnHeat' | 'thunderhead' | 'overgrowth' | 'longDusk';
export type ReactionId = 'wildfire' | 'shatter' | 'conduct' | 'flashpoint' | 'rudeAwakening';
// What the player calls out as captain
export type CommandId = 'press' | 'brace' | 'mend' | 'gap' | 'toll' | 'notYet' | 'allHands' | 'comeAbout' | 'turnTide';
// Helpers that stay for a few rounds
export type SummonId = 'swarm' | 'shade' | 'snowman' | 'smallSun' | 'pinwheel';
export type TemperamentId = 'even' | 'fierce' | 'stout' | 'fleet' | 'hale' | 'sly' | 'stern' | 'wild';
export type ArenaMode = 'normal' | 'highStakes';
// Practice fights leave no mark on anybody
export type SoloMode = ArenaMode | 'adventure' | 'tower' | 'practice' | 'deep' | 'trial';
export type BattleMode = SoloMode | 'duel';
export type SkillTarget = 'enemy' | 'ally' | 'self' | 'team' | 'foes';

export interface ApiError { error: { code: string; message: string; fields?: Record<string, string> } }

export interface Stats { hp: number; atk: number; def: number; spd: number }

export interface SpeciesView {
  // Sprite names the folder of its artwork
  id: number; name: string; sprite: string; elements: Element[]; role: Role; tier: Tier; base: Stats;
  weakTo: Element[]; resists: Element[]; source: SpeciesSource;
  // Its place in its line, both 1 for a kind without one
  stage: { at: number; of: number };
}

export type SkillSlot = 'knack' | 'element' | 'signature';
// One thing an ability does, in a few words, built from its rules
export type FactIcon =
  | 'damage' | 'heal' | 'barrier' | 'guard' | 'buff' | 'debuff' | 'status' | 'tempo' | 'momentum' | 'weather' | 'summon' | 'stance' | 'special';
export interface FactView { icon: FactIcon; text: string }
export interface UltimateView {
  id: string; name: string; description: string; target: SkillTarget; element: Element | null; facts: FactView[];
  // Percent that trained skills add
  training: number;
}
export interface SkillView {
  id: string; name: string; description: string; rank: number; maxRank: number; slot: SkillSlot;
  cooldown: number; target: SkillTarget; anyone?: boolean; element: Element | null; signature: boolean; upgradeCost: number | null;
  // Percent of its first strength that each rank adds
  rankBonus: number;
  // Null at the highest rank, and until the creature knows it
  next: RankUpView | null;
  // Ranks that open something, in order
  rungs: RungView[];
  // What the last form of the line adds, null when it already has it
  grows: string | null;
  // Null once the creature knows it
  unlocksAt: number | null;
  facts: FactView[];
}
// One number of something, now and after
export interface GrowthView { icon: FactIcon; label: string; from: string; to: string }
export interface RungView { rank: number; name: string; text: string; reached: boolean }
// Opens is new with this rank, null when only numbers grow
export interface RankUpView { rank: number; dust: number; echoes: number; grows: GrowthView[]; opens: { name: string; text: string } | null }
export interface StarUpView { star: number; shards: number; levelCap: { from: number; to: number }; stats: { from: Stats; to: Stats }; opens: { name: string; text: string } | null }
export interface PassiveView { name: string; description: string }
export type EvolutionNeedKind =
  | 'level' | 'dust' | 'keepsake' | 'memory' | 'kinds' | 'friend' | 'island' | 'secrets' | 'tower' | 'star' | 'rank' | 'fed' | 'bond' | 'find' | 'amber' | 'echoes' | 'trial';
// Text is only a hint, and the numbers are 0, until the need is known
export interface EvolutionNeedView {
  kind: EvolutionNeedKind; text: string; known: boolean; met: boolean; progress: number; target: number;
  // Set when evolving spends it. Echoes belong to the family
  cost: Resource | 'echoes' | null;
}
export type VowId = 'nobodyFalls' | 'ownHands' | 'everybodyWhole' | 'swallowTheDark' | 'letItRise' | 'eyesOnIt';
export interface VowView { id: VowId; name: string; text: string }
// A meeting with what it could become. Won and with the vow kept, it is passed
export interface TrialView {
  name: string; text: string; vow: VowView; level: number; foes: FoesView;
  tries: number; passed: boolean;
  // Null once it may be tried
  opensWith: string | null;
}
export interface TrialBody { targetSpeciesId: number; creatureIds: string[] }
export interface EvolutionPathView {
  speciesId: number;
  // Null until the player has met this form or can evolve into it
  species: SpeciesView | null;
  whisper: string; needs: EvolutionNeedView[]; ready: boolean;
  // Only great evolutions have one
  trial: TrialView | null;
  changes: { stats: Stats; role: Role; knack: PassiveView; element: PassiveView; signature: PassiveView; ultimate: PassiveView; trait: PassiveView; passive: PassiveView } | null;
}

// A befriended driftkin is a Familiar, and this is how close it feels
export type NatureId = 'playful' | 'shy' | 'curious' | 'sleepy' | 'mischievous' | 'protective' | 'affectionate';
export type MoodId = 'content' | 'playful' | 'sleepy' | 'hungry' | 'curious' | 'proud' | 'shaken';
export type AffinityRank = 0 | 1 | 2 | 3 | 4 | 5;
// Which unlocked looks it wears
export interface Look { skin: boolean; accessory: boolean; voice: boolean }
export interface BondBrief {
  affinity: number; rank: AffinityRank; rankName: string;
  // Affinity where this rank began and where the next begins
  from: number; next: number | null;
  nature: NatureId; mood: MoodId; look: Look;
}

// What somebody can do for a team, read from its abilities
export type TalentId =
  | 'heals' | 'shields' | 'taunts' | 'revives' | 'cures' | 'strengthens' | 'quickens' | 'momentum'
  | 'sweeps' | 'breaks' | 'strips' | 'weakens' | 'slows' | 'burn' | 'chill' | 'shock' | 'poison' | 'sleep' | 'marked' | 'weather' | 'summons';

// How well a player knows a whole family. Earned counts every echo there ever was
export type MasteryRank = 0 | 1 | 2 | 3 | 4 | 5;
export interface MasteryBrief { family: number; rank: MasteryRank; echoes: number }
export interface MasteryGift { rank: MasteryRank; name: string; text: string; at: number; reached: boolean }
export interface MasteryView extends MasteryBrief { name: string; earned: number; next: number | null; gifts: MasteryGift[]; sources: string[] }
// Named after its first form, once that one was met
export interface FamilyView { root: string | null; mastery: MasteryView }
// Raised was evolved by the player, grown was found like that
export type Origin = 'raised' | 'grown';

export interface CreatureView {
  // One sentence on what it does in a fight, and the same as marks
  gist: string; talents: TalentId[];
  id: string; species: SpeciesView; level: number; exp: number; expToNext: number | null; levelCap: number;
  star: number; maxStar: number; starUpCost: number | null;
  starNext: StarUpView | null; starRungs: { star: number; name: string; text: string; reached: boolean }[];
  origin: Origin | null; mastery: MasteryBrief;
  // At the mill until then, null when it is home
  awayUntil: string | null;
  temperament: { id: TemperamentId; name: string; up: keyof Stats | null; down: keyof Stats | null };
  stats: Stats; power: number; skills: SkillView[]; ultimate: UltimateView; passive: PassiveView; trait: PassiveView;
  evolutions: EvolutionPathView[]; wins: number; bond: BondBrief;
}

export type CareAct = 'pet' | 'feed' | 'play' | 'talk' | 'rest' | 'gift' | 'practise';
export type CareOutcome = 'loved' | 'liked' | 'shy' | 'bored' | 'disliked';
export type BondGiftKind = 'taste' | 'talk' | 'idle' | 'emote' | 'accessory' | 'scene' | 'greeting' | 'voice' | 'errand' | 'skin' | 'lore' | 'frame';
export interface BondGift { kind: BondGiftKind; name: string; text: string }
export interface BondStep { rank: AffinityRank; name: string; at: number; reached: boolean; gifts: BondGift[] }
// Null until the player finds out
export interface Tastes { food: Food | null; gift: Gift | null; loves: CareAct | null; dislikes: CareAct | null; home: string | null }
export interface WishView { act: CareAct; hint: string; granted: boolean }
export interface SceneView { id: string; title: string; opensAt: AffinityRank; seen: boolean; lines: StoryLine[] | null }
// A daily one moves on once a day
export interface ErrandView { title: string; text: string; progress: number; target: number; state: 'active' | 'ready' | 'done'; daily: boolean }
export interface CompanionView {
  creature: CreatureView;
  nature: { name: string; text: string; knack: string };
  moodText: string; says: string; tastes: Tastes;
  // Empty until wishes open in the guide
  wishes: WishView[]; wishesEndAt: string;
  // Acts that already counted today
  spent: CareAct[];
  ladder: BondStep[]; scenes: SceneView[]; errand: ErrandView | null;
  emote: string | null;
}
export interface CareBody { act: CareAct; item?: Treat }
export interface CareResult {
  companion: CompanionView; balances: Balances; act: CareAct; outcome: CareOutcome; text: string;
  // Affinity it gained
  gained: number; wish: boolean; learned: (keyof Tastes)[]; rankUp: BondStep | null;
}
export interface LookBody { skin?: boolean; accessory?: boolean; voice?: boolean }
export interface SceneBody { sceneId: string }
// Before and after, for the evolution scene
export interface EvolveResult { creature: CreatureView; from: { species: SpeciesView; stats: Stats; power: number }; balances: Balances }

export interface PlayerView {
  id: string; username: string; trainerLevel: number; trainerExp: number; trainerExpToNext: number;
  balances: Balances; creatureCount: number; needsStarter: boolean; loadout: string[];
  record: { wins: number; losses: number };
  title: string | null; flag: FlagView | null; goalsReady: number; towerBest: number; storyFinished: boolean;
  journey: JourneyView;
}

// What the guide opens, for good, one by one
export type Feature =
  | 'cove' | 'starter' | 'care' | 'harbour' | 'adventure' | 'captain' | 'encounter' | 'collection' | 'almanac' | 'journal' | 'bonds'
  | 'arena' | 'evolution' | 'tower' | 'deep' | 'duels' | 'highStakes' | 'tides'
  // Opened by deeds, not by the guide
  | 'mill' | 'mate' | 'stair' | 'orrery' | 'calling';
export interface JourneyStepView {
  id: string; at: number; of: number; title: string; task: string; tip: string;
  // Screen where it is done
  to: string; progress: number; target: number;
}
// Step is null once the guide is finished
export interface JourneyView { step: JourneyStepView | null; open: Feature[] }
export interface LessonView { id: string; title: string; text: string[]; feature: Feature | null; state: 'done' | 'now' | 'ahead' }
export interface GuideView { journey: JourneyView; lessons: LessonView[]; locks: { feature: Feature; name: string; opensWith: string }[] }
export interface LandmarkBody { landmarkId: string }
export interface LandmarkResult extends GuideView { text: string }

export interface AuthResponse { accessToken: string; player: PlayerView }
export interface Credentials { username: string; password: string }
export type AccountStatus = 'active' | 'suspended' | 'banned';
// Shown once, and only their hashes are kept
export interface NewAccountResponse extends AuthResponse { recoveryCodes: string[] }
// New codes only after a code from the office
export interface RecoveredResponse extends AuthResponse { recoveryCodes?: string[] }
export interface RecoverBody { username: string; code: string; password: string }
export interface PasswordBody { password: string }
export interface ChangePasswordBody { current: string; password: string }
// Saved is what the player says about them
export interface RecoveryView { left: number; of: number; saved: boolean }
export interface AccountView { username: string; createdAt: string; recovery: RecoveryView }
export interface RecoveryCodesResponse { codes: string[]; recovery: RecoveryView }

export interface StarterResponse { options: SpeciesView[] }
export interface ChooseStarterBody { speciesId: number }

// Where driftkin gather. The first one is home
export type PlaceId = 'glade' | 'stair' | 'orrery';
export type HabitId = 'patience' | 'shadows' | 'lens';
export interface PlaceView {
  id: PlaceId; name: string; where: string; tagline: string; elements: Element[];
  open: boolean; opensWith: string | null;
  habit: { id: HabitId; name: string; text: string };
  // Chance of tier 6 and up for a plain search, and of somebody grown
  rare: number; grown: number;
  // Kinds that live here, how many are befriended, and the ones found nowhere else
  kinds: { all: number; befriended: number; onlyHere: { species: SpeciesView | null; befriended: boolean }[] };
  // Comes more often this week
  passing: { species: SpeciesView | null; endsAt: string } | null;
  // Element the lens points at
  lens: Element | null;
  // Not looked around yet today
  look: boolean;
  // Told once, on the first visit
  arrival: StoryLine[] | null;
}
export interface LensBody { element: Element | null }
export interface PlaceBody { place: PlaceId }
export interface LookAroundResult { text: string; balances: Partial<Balances>; state: GachaState }
// Two guests of the same tier under the water, until one is called. The outline gives the kind away to who knows it
export interface ShadowView { index: 0 | 1; elements: Element[]; sprite: string; meeting: Meeting; hint: string }
export interface ShadowBody { index: 0 | 1 }

// Every chance is a percent, 0 to 100
// New was never seen before, known is not in the crew
export type Meeting = 'new' | 'known' | 'crew';
// How a ring closes in: evenly, faster at the end, slower at the end, or swaying
export type Pace = 'even' | 'rush' | 'linger' | 'sway';
// Times are milliseconds from the start. Touch it when it meets the glow, and leave a decoy alone.
// A long one is held for this many milliseconds, then let go
export interface RingView { opens: number; meets: number; perfect: number; good: number; pace: Pace; decoy: boolean; hold: number | null }
export type Touch = 'perfect' | 'good' | 'missed' | 'startled' | 'ignored';
// The bait is spent, the guest is waiting. The rare take a breath between two verses
export interface ApproachView { charm: Charm; rings: RingView[]; length: number; breath: { from: number; until: number } | null }
// When a touch began, and for a long ring when it was let go
export type Press = number | [began: number, ended: number];
// What the chance is made of. Factor 1 changes nothing
export interface ChancePart { id: 'base' | 'trust' | 'standing' | 'company' | 'kin' | 'newcomer'; name: string; factor: number }
// Least with every ring missed, best with every ring perfect
export interface ChanceView { least: number; best: number }
export interface EncounterView {
  id: string; species: SpeciesView; epithet: string; rumour: string; meeting: Meeting; nature: NatureId | null;
  // One of its kind was a friend, also if it has grown up since. The crew can make the offer then
  befriended: boolean;
  // Attempts it has turned down, and how many it stays for
  refusals: number; attempts: number;
  base: number; parts: ChancePart[]; chances: Record<Charm, ChanceView>;
  approach: ApproachView | null;
  // It got away before, or the tide of the day brought it
  trail: boolean; favoured: boolean;
  place: PlaceId;
  // Came as a later form, and stands at this level
  grown: { level: number } | null;
}
// Shift is the chance of the tiers it favours, for a plain search and with this bait
export interface LureView { charm: Charm; cost: number; text: string; shift: { from: number; to: number } | null }
// Followed only where it leads
export interface TrailView { species: SpeciesView; escapes: number; leadsTo: PlaceId[] }
export interface GachaState {
  // Where the player stands, and every hollow there is
  place: PlaceId; places: PlaceView[];
  // Set while two wait to be chosen from, and then there is no encounter yet
  shadows: { id: string; tier: Tier; options: ShadowView[] } | null;
  encounter: EncounterView | null; balances: Balances;
  // Guests of an old party who still wait
  waiting: number;
  pity: { drawsSinceRare: number; guaranteedAt: number; rareTier: Tier; chance: number };
  lures: LureView[]; trails: TrailView[]; favoured: { elements: Element[]; endsAt: string };
  // Rarest that comes now, and what brings the next
  standing: { kinds: number; tier: Tier; next: { tier: Tier; at: number } | null; newcomer: number };
}
// Bait can be scattered in place of a search
export interface DrawBody { currentEncounterId: string | null; lure?: Charm }
// An attempt that counts on fewer refusals than there were is turned down
export interface ApproachBody { encounterId: string; charm: Charm; refusals: number }
// Touches in milliseconds from the start. Null lets the lead Familiar do it
export interface OfferBody { encounterId: string; refusals: number; touches: Press[] | null }
// Learned is set when somebody better grown came, and the one at home caught up
export interface DuplicateView { starGained: boolean; shards: number; dust: number; echoes: number; mastery: MasteryView; rankUp: MasteryGift | null; learned?: { from: number; to: number } }
export interface OfferResult {
  caught: boolean;
  // It has gone, and left a trail
  escaped: boolean;
  chance: number; touches: Touch[]; quality: number; creature: CreatureView | null;
  // The missed ring that a run of Perfects made up for
  mended: number | null;
  duplicate: DuplicateView | null; consolation: Partial<Balances>; state: GachaState;
}
export interface PlaceOdds {
  id: PlaceId; name: string;
  encounter: { tier: Tier; chance: number; speciesCount: number }[];
  // Of every search, and how many of them are a last form
  grown: { chance: number; last: number };
}
export interface OddsResponse {
  places: PlaceOdds[]; kindsNeeded: { tier: Tier; kinds: number }[];
  // How much more often within a tier
  factors: { favoured: number; fresh: number; passing: number; lens: number };
  kin: { owned: number; perRank: number; glowPerRank: number };
  // What a first mate's hands are worth
  mate: { touch: Touch; text: string };
  catch: { tier: Tier; base: number; attempts: number; chances: Record<Charm, ChanceView> }[];
  charms: Record<Charm, { factor: number; text: string }>;
  // Tune is the run of Perfects that makes up for one miss
  approach: { least: number; best: number; tune: number };
  pity: { guaranteedAt: number; rareTier: Tier; growsFrom: number; growsBy: number };
  trust: number; standing: { perKind: number; upTo: number }; company: number; cap: number; trailChance: number;
  // Refusals a guest from a trail starts with
  trailTrust: number;
  newcomer: { least: number; best: number; until: number };
}

// The first mate searches. One guest for each request, and the browser asks again
export type CallStop = 'fresh' | 'grown' | 'tier' | 'species' | 'noDraws' | 'noBait' | 'approach';
export interface CallPlan {
  place: PlaceId;
  // Stops for everybody new and everybody grown as well
  tier: Tier | null; species: number | null;
  // Best bait first. Nothing else is touched
  bait: Charm[];
  // How often to offer to a kind that was befriended before
  offers: 0 | 1 | 2 | 3 | 4 | 5;
}
export interface CallBody { plan: CallPlan; currentEncounterId: string | null }
export interface CallOffer { charm: Charm; chance: number; accepted: boolean }
export interface CallResult {
  // Null when there was nothing to search with
  guest: { species: SpeciesView; meeting: Meeting; grown: boolean; trail: boolean } | null;
  // Waits means that it is still there, for the player
  outcome: 'joined' | 'passedBy' | 'escaped' | 'waits' | 'none';
  offers: CallOffer[]; duplicate: DuplicateView | null;
  spent: Partial<Balances>; stop: { why: CallStop; text: string } | null; state: GachaState;
}

// What the player knows as captain, and what goes into battle
export interface CommandInfo { id: CommandId; name: string; description: string; cost: number; rest: number; once: boolean; facts: FactView[] }
export interface CaptainSheet {
  slots: number; resolve: { start: number; most: number };
  commands: (CommandInfo & { known: boolean; chosen: boolean; learnedFrom: string | null })[];
}
export interface CommandsBody { commandIds: CommandId[] }

// Lessons that are played
export type PracticeId = 'turns' | 'elements' | 'together' | 'ultimates' | 'captain' | 'weather' | 'evolution' | 'catching';
// Guided ones belong to the guide, the others are extra
export interface PracticeView { id: PracticeId; title: string; text: string; teaches: string[]; guided: boolean; battle: boolean; done: boolean; feature: Feature; open: boolean; reward: Partial<Balances> }
export interface PracticeBoard { lessons: PracticeView[] }
// Balances holds what a first time pays
export interface PracticeResult { board: PracticeBoard; balances: Partial<Balances> }

// One move played before an audience, for its owner to look at
export interface Rehearsal { battle: BattleView; after: BattleView; events: BattleEvent[] }

export interface VisitorView { id: string; species: SpeciesView; fate: 'joined' | 'left' | 'escaped' | 'here'; refusals: number; cameAt: string }
export interface VisitorsPage { visitors: VisitorView[]; tally: { tier: Tier; met: number; joined: number }[]; total: number; page: number; pageCount: number }

export type RosterSort = 'newest' | 'power' | 'level' | 'tier' | 'element' | 'affinity' | 'name';
export type SortWay = 'down' | 'up';
export interface RosterPage { creatures: CreatureView[]; total: number; page: number; pageCount: number }
export interface EvolveBody { targetSpeciesId: number }
export interface UpgradeSkillBody { skillId: string }
export interface LoadoutBody { creatureIds: string[] }

export type BattleAction =
  | { type: 'attack'; target: string }
  | { type: 'defend' }
  | { type: 'skill'; skillId: string; target: string }
  // Does not end the turn
  | { type: 'command'; commandId: CommandId; target?: string }
  | { type: 'ultimate'; target: string };

export interface UnitView {
  id: string; side: 0 | 1; boss: boolean; name: string; level: number; elements: Element[]; role: Role; tier: Tier;
  sprite: string;
  // Only for show, null for beasts and strangers
  nature: NatureId | null; look: Look | null; rank: AffinityRank;
  hp: number; maxHp: number; barrier: number; guard: number; maxGuard: number;
  broken: boolean; stats: Omit<Stats, 'hp'>; weakTo: Element[]; resists: Element[];
  status: { kind: StatusKind; turns: number } | null;
  // Stock: how many stars, clovers, notes or Momentum it holds
  conditions: { id: ConditionId; name: string; description: string; turns: number; good: boolean; stock?: number }[];
  effects: {
    taunting: boolean; anchored: boolean; extraTurn: boolean; hidden: boolean;
    // Id of the teammate who takes its hits
    coveredBy: string | null;
    // What is stored for its next hit
    nextHit: string | null;
    // Teammates who hit it with a skill this round, one after another
    chain: number;
  };
  trait: PassiveView | null; passive: PassiveView;
  // Anyone means friend and foe may be aimed at
  skills: { id: string; name: string; description: string; target: SkillTarget; element: Element | null; slot: SkillSlot; signature: boolean; cooldown: number; cooldownLeft: number; anyone?: boolean; facts: FactView[] }[];
  // Hidden for the units of another player
  ultimate: UltimateView | null;
  // Unsure when its plan fell through: it will choose again on its turn
  intent: IntentView | null;
  // An arm or a bubble of a Sleeper. It falls with its owner
  part: boolean;
  // A part that has not come up yet
  away?: true;
  // Rounds until a fallen part is back
  backIn?: number;
  // Missing on everybody without one
  quirk?: QuirkView;
}
// A habit of a foe, and what helps against it
export type QuirkId = 'ringleader' | 'bodyguard' | 'hothead' | 'coward' | 'hoarder' | 'copycat';
export interface QuirkKind { id: QuirkId; name: string; text: string; answer: string }
export interface QuirkView extends QuirkKind {
  // What it has gathered so far, null where nothing adds up
  gauge: { value: number; max: number } | null;
  // What that means right now, in a few words
  now: string | null;
  // False while it is Broken or asleep
  awake: boolean;
}
export type QuirkDeed = 'silenced' | 'steps' | 'grows' | 'cools' | 'runs' | 'saves' | 'spends' | 'spills' | 'copies';
export interface IntentHit { id: string; damage: number; fells: boolean }
export interface IntentView {
  label: string; targetId: string | null; danger: 'low' | 'medium' | 'high'; unsure?: true;
  // What it is likely to do to each of yours, barriers not counted
  hits?: IntentHit[];
  // Only great beasts explain themselves
  text?: string; answer?: string;
  // It is still gathering strength, and strikes on the turn after
  winding?: true;
  // It is up already, and comes down on its next turn
  raised?: true;
}

export type CommandTarget = 'team' | 'ally' | 'fallen' | 'enemy' | 'self';
export interface CommandView extends CommandInfo {
  target: CommandTarget; restLeft: number;
  // Why it cannot be given now
  blocked: string | null;
}
export interface CaptainView { resolve: number; most: number; commands: CommandView[]; spoken: boolean }
export interface SummonView { id: string; kind: SummonId; name: string; description: string; side: 0 | 1; owner: string; rounds: number }
export type DamageSource = 'hit' | 'thorns' | 'boss' | 'splash' | 'reaction' | 'fuse' | 'seed' | 'recoil' | 'counter' | 'link' | 'assist' | 'storm' | 'summon' | 'command' | 'splinters';
// What a team can do for each other, asked before a fight
export interface TeamBond {
  id: string; kind: 'reaction' | 'weather' | 'gain'; icon: ReactionId | WeatherId | StatusKind | 'marked'; name: string;
  // Who begins it, and who makes use of it
  from: string[]; to: string[];
  status: StatusKind | 'marked' | null;
}
export interface TeamGap { reaction: string; icon: ReactionId; status: StatusKind; from: string; element: Element }
export interface TeamView { bonuses: string[]; bonds: TeamBond[]; gap: TeamGap | null }

// Even means a duel, where everybody has the same level and strength
export type ScoutRule = 'even';
// One thing a team has, gains or loses. Icon names a picture of its kind
export type ShiftKind = 'bonus' | TeamBond['kind'] | 'covers' | 'talent' | 'worry';
export interface ShiftView { id: string; kind: ShiftKind; icon: TeamBond['icon'] | Element | Role | TalentId | null; name: string; text: string | null }
// Who hits this foe on a weak spot. Without known foes there is one for each element
export interface CoverView { foe: Element[]; weakTo: Element[]; by: string[] }
// Seek is the filter that would help
export interface WorryView extends ShiftView { kind: 'worry'; seek: { role?: Role; talent?: TalentId } | null }
export interface TeamReport extends TeamView {
  covers: CoverView[]; fears: { element: Element; names: string[] }[]; worries: WorryView[];
  talents: { id: TalentId; names: string[] }[];
  // Of all together, and on average
  power: number; speed: number;
  // Its shape on the scale of a lineup, missing without a team
  axes?: Record<AxisId, number>;
}
// What comes of it when somebody joins, or of a member who leaves. Place counts from 0
export interface SwapView {
  place: number; leaves: { id: string; name: string } | null; gains: ShiftView[]; losses: ShiftView[]; power: number; speed: number;
  verdict: 'better' | 'even' | 'worse'; why: string;
}
// Something it sets off with others, and who of yours completes it
export interface LinkView {
  id: string; kind: TeamBond['kind']; icon: TeamBond['icon']; name: string; text: string;
  alone: boolean; team: string[]; roster: string[]; more: number;
}
export interface LookView {
  id: string;
  // As they count in this fight. Best is the highest of yours at the same level
  numbers: { level: number; stats: Stats; power: number; best: Stats };
  // Elements of the coming foes that it hits hard, and that hurt it
  strong: Element[]; wary: Element[];
  // It would do this team good
  fits: boolean;
  links: LinkView[];
  // Best is an index, null for a member of the team
  swaps: SwapView[]; best: number | null;
}
export interface ScoutView { team: TeamReport; looks: LookView[] }
export interface SuggestionView { creatureIds: string[]; text: string }

// Eight ways to win
export type StrategyId = 'balanced' | 'burst' | 'sustain' | 'combo' | 'weather' | 'control' | 'ultimate' | 'slayer';
export type AxisId = 'burst' | 'staying' | 'control' | 'tempo' | 'reach' | 'momentum';
export interface LineupMember { creatureId: string; job: string; why: string }
// What holds it together, and who has a part in it
export interface SynergyView { kind: 'bonus' | 'reaction' | 'weather' | 'gain' | 'trait' | 'command'; icon: TeamBond['icon'] | CommandId | null; name: string; text: string; who: string[] }
// Now joins as it is, grow only needs what is told in needs
export interface UpgradeView { place: number; leaves: { id: string; name: string }; joins: { id: string; species: SpeciesView }; when: 'now' | 'grow'; why: string; needs: string | null }
export interface LineupView {
  strategy: StrategyId; name: string; idea: string;
  // Three steps, read before a fight
  plan: string[];
  members: LineupMember[]; synergies: SynergyView[];
  strengths: string[]; weaknesses: string[]; counters: string[];
  // From 0 to 100, beside the best that this crew could do
  axes: Record<AxisId, number>;
  // Commands that suit it
  commands: { id: CommandId; name: string; why: string }[];
  // How it stands against the foes that were asked about, null without any
  against: { score: number; text: string } | null;
  upgrades: UpgradeView[];
  // What the crew has nobody for, null when it is all there
  lacks: string | null;
}
export interface SavedLineup { slot: number; name: string; creatureIds: string[] }
export interface LineupsView {
  lineups: LineupView[]; saved: SavedLineup[]; slots: number;
  // Best for these foes first, with a reason
  picks: { strategy: StrategyId; why: string }[];
}
export interface SaveLineupBody { name: string; creatureIds: string[] }
// The same reading for a team that the player made
export interface DryRunBody { creatureIds: string[]; foes?: Element[][]; level?: number }
export interface DryRunView {
  fights: number; won: number;
  // On average, over the fights that were won
  rounds: number | null;
  falls: { id: string; name: string; share: number }[];
  text: string; advice: string | null;
}

// Where Familiars turn the wheel of the harbour
export type ProgramId = 'wheel' | 'errands' | 'songs';
export interface ProgramView {
  id: ProgramId; name: string; text: string; hours: number[]; open: boolean; opensWith: string | null;
  // Wanted for errands today
  wanted: Element | null;
}
// What it would come home with. Capped says that nobody could teach it more
export interface ShiftForecast { hours: number; exp: number; levelTo: number; capped: boolean; also: string | null }
export interface MillWorkerView {
  id: string; creature: CreatureView; program: ProgramId; hours: number; startedAt: string; endsAt: string; ready: boolean;
  forecast: ShiftForecast;
  // What it has learned so far, should it be called home
  soFar: number;
}
export interface MillView {
  level: number; places: number; workers: MillWorkerView[]; programs: ProgramView[];
  // Nobody learns beyond this
  ceiling: { level: number; name: string | null };
  upgrade: { level: number; cost: Partial<Balances>; brings: string[] } | null;
  books: { id: Book; name: string; text: string; exp: number; owned: number }[];
}
export interface StartShiftBody { creatureId: string; program: ProgramId; hours: number }
export interface ForecastQuery { creatureId: string; program: ProgramId }
export interface ShiftResult {
  mill: MillView; creature: CreatureView; levelBefore: number; expGained: number; balances: Partial<Balances>;
  echoes: number; mastery: MasteryView | null; early: boolean; text: string;
}
export interface ReadBody { book: Book; count: number }
export interface ReadResult { creature: CreatureView; levelBefore: number; expGained: number; used: number; balances: Balances; text: string }

export interface WeatherKind { id: WeatherId; name: string; description: string; elements: [Element, Element] }
export interface WeatherView extends WeatherKind { roundsLeft: number }
// What an action of the acting creature would do on average. Action is 'attack', 'ultimate' or a skill id
export interface ForecastView {
  action: string; target: string; damage: number; effect: 'normal' | 'weak' | 'resist';
  reaction: { id: ReactionId; name: string } | null; breaks: boolean; fells: boolean;
  // Enough to fell it, but it cannot fall yet
  holds?: true;
}
// All announced blows on one of yours together, after its barrier
export interface ThreatView { id: string; damage: number; falls: boolean }
// What a move leaves of them. Action is 'defend' or the id of a command, and only those it helps are listed
export interface ShelterView { action: string; threats: ThreatView[] }
// Tells the screen how to stage an action
export type MoveStyle = 'melee' | 'ranged' | 'area' | 'support' | 'guard' | 'ultimate';
// By names the unit that caused it
export type BattleEvent =
  | { t: 'round'; round: number }
  | { t: 'turn'; unit: string }
  // Id is 'attack', 'defend' or the id of the ability
  | { t: 'move'; unit: string; id: string; name: string; target: string | null; style: MoveStyle; element: Element | null }
  | { t: 'command'; side: 0 | 1; id: CommandId; name: string; unit: string; target: string | null }
  | { t: 'resolve'; side: 0 | 1; value: number }
  | { t: 'chain'; unit: string; links: number; by: string }
  | { t: 'summon'; how: 'comes' | 'acts' | 'leaves'; summon: SummonView }
  // A fallen one stands up again
  | { t: 'revive'; unit: string; hp: number; by?: string }
  | { t: 'damage'; unit: string; amount: number; absorbed: number; hp: number; barrier: number; effect: 'normal' | 'weak' | 'resist'; crit: boolean; source: DamageSource; by?: string }
  | { t: 'tick'; unit: string; amount: number; hp: number; kind: StatusKind; by?: string }
  | { t: 'miss'; unit: string }
  // Via is what passed it on
  | { t: 'heal'; unit: string; amount: number; hp: number; by?: string; via?: 'heartstring' | 'threads' }
  // Left is what remains, or is held
  | { t: 'caught'; unit: string; by: string; how: 'glass' | 'threads'; amount: number; left: number }
  // A Sleeper raises something. It falls on its next turn
  | { t: 'tell'; unit: string; id: string; name: string; target: string | null; text: string }
  // The right answer to it. Its Guard breaks at once
  | { t: 'answered'; unit: string; id: string; text: string; by?: string }
  | { t: 'phase'; unit: string; phase: BossPhase; name: string; text: string; boss: BossView }
  // Everybody is back where they were
  | { t: 'rewind'; units: { unit: string; hp: number }[] }
  // A part comes up for the first time, or looks like somebody else now
  | { t: 'arrive'; unit: string; name: string; sprite: string; elements: Element[]; hp: number; maxHp: number; guard: number }
  // Tips over instead of fainting, and comes back up
  | { t: 'tip'; unit: string; up: boolean; hp: number }
  | { t: 'barrier'; unit: string; amount: number; barrier: number; by?: string }
  | { t: 'guard'; unit: string; guard: number }
  | { t: 'break'; unit: string; by?: string }
  | { t: 'recover'; unit: string }
  | { t: 'status'; unit: string; kind: StatusKind; turns: number; by?: string }
  | { t: 'cured'; unit: string; kind: StatusKind }
  | { t: 'condition'; unit: string; id: ConditionId; turns: number }
  | { t: 'conditionEnd'; unit: string; id: ConditionId }
  | { t: 'skip'; unit: string; reason: 'broken' | 'sleep' | 'shock' | 'held' }
  | { t: 'effect'; unit: string; name: 'focus' | 'taunt' | 'anchor' | 'extraTurn' | 'endured' | 'hidden' | 'cover' | 'refresh' }
  | { t: 'weather'; weather: WeatherView | null }
  | { t: 'reaction'; unit: string; id: ReactionId; name: string; by: string }
  | { t: 'trait'; unit: string; name: string }
  // A habit at work. Other is whoever it was about, quirk is how it stands now
  | { t: 'quirk'; unit: string; deed: QuirkDeed; text: string; quirk: QuirkView; other?: string }
  | { t: 'order'; unit: string; change: 'hurried' | 'delayed'; order: string[] }
  | { t: 'pressure'; percent: number }
  | { t: 'momentum'; side: 0 | 1; value: number }
  | { t: 'faint'; unit: string; by?: string }
  | { t: 'boss'; text: string; boss: BossView }
  // How a Sleeper stands after whatever came right before it, without a word
  | { t: 'stage'; boss: BossView }
  | { t: 'end'; winner: 0 | 1 };

// Portrait is the id of a person
export interface StoryLine { speaker: string | null; portrait: string | null; text: string }
export type BossPhase = 1 | 2 | 3;
// Label says what fills up
export interface BossGauge { value: number; max: number; label?: string }
// The big move it is about to make. Breaking its Guard stops it
export interface OmenView {
  name: string; text: string; roundsLeft: number;
  // What helps against it, whom it is meant for, and how far an answer has come
  answer?: string; target?: string | null; progress?: BossGauge | null;
}
// Something that hangs over one unit, or over a place in the order
export interface BossMark { icon: 'anchor' | 'bolt' | 'lamp' | 'bubble' | 'hand'; text: string; unit?: string; place?: number }
export interface BossView {
  name: string; rule: string; phase: BossPhase; notice: string; gauge: BossGauge | null; omen: OmenView | null;
  // Null for a Warden
  sleeper: SleeperStage | null;
}
export interface SleeperStage {
  id: SleeperId; depth: Depth;
  // The one that cannot sleep this week
  restless: boolean;
  // Shares of its health where the next phases begin
  gates: number[]; phaseName: string; marks: BossMark[];
  // Health it will go back to, if nobody stops it
  ghost: number | null;
  // How far the team has come with what its rule asks for
  row: BossGauge | null;
  // Its own next move, null while something is raised or it is down
  next: { name: string; danger: 'low' | 'medium' | 'high'; winds: boolean } | null;
}
export interface UnitSummary { name: string; sprite: string; element: Element; dealt: number; taken: number; healed: number; shielded: number; knockouts: number; fainted: boolean }
export interface BattleRewards {
  balances: Partial<Balances>; trainerExp: number;
  creatures: { id: string; name: string; expGained: number; levelBefore: number; levelAfter: number; affinity: number; rankUp: string | null }[];
  exiled: { id: string; name: string } | null; story: StoryLine[];
  // Empty on battles from before they existed
  summary: UnitSummary[];
  // Who can evolve since this battle
  stirring: { id: string; name: string }[];
  // A Warden teaches one, the first time
  learned?: Pick<CommandInfo, 'id' | 'name' | 'description'>;
  deep?: DeepRewards;
  // Passed needs a win and a vow that held
  trial?: { creatureId: string; name: string; into: string; passed: boolean; kept: boolean; text: string };
}
// The first mate at the helm
export type Stance = 'balanced' | 'aggressive' | 'defensive' | 'boss';
export interface StanceView { id: Stance; name: string; text: string; open: boolean; opensWith: string | null }
// Blocked says why this fight has to be fought by hand
export interface MateView { stances: StanceView[]; blocked: string | null }
export interface MateBody { version: number; stance: Stance }
export interface VowStandView extends VowView { state: 'open' | 'kept' | 'broken'; gauge: BossGauge | null }
export interface BattleView {
  id: string; mode: BattleMode; version: number; round: number; activeUnit: string | null; order: string[];
  // As far as anyone can tell now
  nextOrder: string[];
  units: UnitView[]; momentum: [number, number]; teamBonuses: string[]; setUp?: SetUpView; winner: 0 | 1 | null; rewards: BattleRewards | null;
  boss: BossView | null; islandId: string | null;
  // Set in practice fights
  lesson: PracticeId | null; drill: DrillView | null;
  weather: WeatherView | null;
  // Null where nobody commands. A rival only shows what it could spend
  captain: CaptainView | null; rivalResolve: number | null;
  summons: SummonView[];
  // Extra damage for everybody in a long battle, in percent
  pressure: number;
  // Empty while a drill asks for the plates to be read
  forecast: ForecastView[];
  // Moves that would soften what foes have announced
  shelter?: ShelterView[];
  // Null where nobody may take over, and before the player has one
  mate: MateView | null;
  // Set in a trial
  vow: VowStandView | null;
}
// What any hit of the own team may leave
export interface SetUpView { percent: number; leaves: (StatusKind | 'marked')[] }
export interface StartBattleBody { mode: ArenaMode; creatureIds: string[]; wagerId?: string }
export interface BattleActionBody { version: number; action: BattleAction }
// Opening is the board before any event
// Mate is set when the first mate chose, with its reason
export interface BattleStep { battle: BattleView; events: BattleEvent[]; opening?: BattleView; mate?: { action: BattleAction; why: string } }
export interface ActiveBattleResponse { battle: BattleView | null }

// One step of a guided fight. Only what it asks for is allowed
export interface DrillView {
  at: number; of: number; title: string;
  // What the last step did, and why it worked
  result: DrillResult | null;
  // Whether it was what was asked for
  right: boolean;
  // Read one after another, before anything is asked
  pages: DrillPage[];
  // Null lets the player do as they like
  asks: DrillAsk | null;
  // Free turns to come, null while something is asked. At 0 the fight only waits for the goal
  free: number | null;
  // What the free turns want to see once, null before them
  goal: DrillGoal | null;
}
export interface DrillGoal { task: string; done: boolean }
// Numbers side by side. The first is what happened
export interface DrillNumber { label: string; value: number }
export interface DrillResult { title: string; text: string; compare: DrillNumber[] }
export interface DrillPage extends StoryLine { look: DrillLook | null; compare: DrillNumber[] }
// What a page points at. Id is a unit, or a card
export type DrillPlace = 'order' | 'weather' | 'momentum' | 'bonuses' | 'resolve' | 'unit' | 'plate' | 'sign' | 'guard' | 'card';
export interface DrillLook { at: DrillPlace; id?: string }
export interface DrillAsk {
  task: string;
  // Lit moves: 'attack', 'defend', 'ultimate', or the id of a skill or command
  // More than one means that choosing is the task
  cards: string[];
  // Units they may be aimed at, empty when there is nothing to choose
  targets: string[];
  // Said to every other move, and to every other target
  refusal: string;
}

// Great beasts under the islands, each with a rule of its own
export type SleeperId = 'harrowhull' | 'axolullaby' | 'fugurnace' | 'tempesteel' | 'horologgerhead';
export type Depth = 1 | 2 | 3;
export type FlagId = SleeperId;
// Gilded once its owner was beaten at the greatest depth
export interface FlagView { id: FlagId; name: string; gilded: boolean }
export type TwistId = 'moonless' | 'ebb' | 'thinIce' | 'heavyAir' | 'echoes';
export interface TwistView { id: TwistId; name: string; text: string }
export interface SleeperFeatView { id: string; name: string; text: string; done: boolean; reward: Partial<Balances> }
export interface DepthView {
  depth: Depth; name: string; level: number; state: 'locked' | 'open' | 'beaten'; lockedBy: string | null;
  // What a first win pays, and what comes along with it
  reward: Partial<Balances>; again: Partial<Balances>; brings: string[];
  // Rounds of the quickest win
  best: number | null;
}
export interface SleeperView {
  id: SleeperId; name: string; epithet: string; islandId: string; place: string; sprite: string; elements: Element[]; weakTo: Element[];
  open: boolean; opensWith: string | null; story: StoryLine[];
  phases: { name: string; text: string }[];
  // What was learned about it, a little more with every try
  notes: { text: string | null; hint: string }[];
  depths: DepthView[]; feats: SleeperFeatView[]; tries: number; wins: number;
  familiar: { name: string | null; sprite: string | null; joined: boolean };
}
// One of them turns over in its sleep, each week with a twist
export interface RestlessView { sleeperId: SleeperId; depth: Depth; twist: TwistView; reward: Partial<Balances>; done: boolean; endsAt: string }
export interface DeepView { sleepers: SleeperView[]; restless: RestlessView | null; flags: FlagView[]; flag: FlagId | null }
export interface StartSleeperBody { sleeperId: SleeperId; depth: Depth; creatureIds: string[]; restless?: boolean }
export interface FlagBody { flag: FlagId | null }
export interface DeepRewards {
  sleeperId: SleeperId; depth: Depth;
  // The first time at this depth
  first: boolean; familiar: CreatureView | null; title: string | null; flag: FlagView | null; feats: string[]; learned: string[];
  // After a defeat: what hurt most, and what helps against it
  // No share where one move alone was not the reason
  advice: { name: string; share: number | null; text: string } | null;
}

export type Wind = 'east' | 'west';
export type NodeKind =
  | 'battle' | 'rival' | 'elite' | 'event' | 'camp' | 'hidden' | 'warden'
  | 'lamp' | 'spring' | 'vane' | 'seal' | 'unknown';
// Who waits, as far as anyone can tell before the fight
export interface FoesView { count: number; elements: Element[]; quirks?: QuirkKind[] }
export interface IslandNodeView {
  id: string; name: string; kind: NodeKind; x: number; y: number; level: number | null; exits: string[]; cleared: boolean;
  foes: FoesView | null; bossRule: { name: string; text: string } | null;
  firstReward: Partial<Balances> | null; story: StoryLine[];
  // The fight here begins in it
  weather: WeatherKind | null;
  // Added on arrival, null where heat does not matter
  heat: number | null;
  // Exits that only hold in one wind
  bridges: { to: string; wind: Wind }[];
}
export interface IslandView {
  id: string; name: string; tagline: string; levels: [number, number]; travelRule: { name: string; text: string } | null;
  unlocked: boolean; lockedBy: string | null; nodes: IslandNodeView[]; camps: string[]; completed: boolean;
}
// Chance and health are percents, 0 to 100
export interface ChoiceView { id: string; label: string; outcomes: { chance: number; hint: string }[] }
export interface ExpeditionMemberView {
  creatureId: string; name: string; sprite: string; element: Element; role: Role; level: number; health: number;
}
export interface ExpeditionView {
  id: string; islandId: string; nodeId: string | null; moves: string[]; choices: ChoiceView[]; inBattle: boolean;
  team: ExpeditionMemberView[]; wind: Wind | null; blocked: { nodeId: string; reason: string }[];
  gauge: { label: string; value: number; max: number; text: string; danger: boolean } | null;
  knack: KnackView | null;
}
// What the nature of whoever walks in front does for the team
export interface KnackView { nature: NatureId; name: string; text: string; spent: boolean; hint: string | null }
// Knack is a line when it helped just now
export interface AdventureResult { text: string; balances: Partial<Balances>; find: FindView | null; knack: string | null }
export interface AdventureView { islands: IslandView[]; expedition: ExpeditionView | null }
export interface AdventureStep {
  adventure: AdventureView; battle: BattleStep | null; result: AdventureResult | null;
}

// Things with a story, kept in the journal
export interface FindView { id: string; name: string; text: string }

export type CornerId = 'shore' | 'grove' | 'cave' | 'jetty';
export type TideId = 'lanternNight' | 'fogBell' | 'fallingStars' | 'marketDay' | 'gullRaid';
export interface TideView { id: TideId; name: string; text: string; endsAt: string; favours: CareAct[] }
export interface CoveSpotView { id: string; corner: CornerId; name: string; hint: string; searched: boolean }
export interface CornerView { id: CornerId; name: string; open: boolean; opensWith: string | null }
export interface CoveView {
  corners: CornerView[]; spots: CoveSpotView[]; crew: CreatureView[]; finds: FindView[];
  // Landmarks of the first morning
  looked: string[];
  // Null until the guide opens them
  tide: TideView | null; swapsLeft: number; refreshesAt: string;
}
export interface SearchResult { cove: CoveView; text: string; balances: Partial<Balances>; find: FindView | null }
export interface SwapBody { give: Treat; take: Treat }
export interface StartExpeditionBody { islandId: string; campId: string | null; creatureIds: string[] }
export interface MoveExpeditionBody { nodeId: string }
export interface JoinExpeditionBody { creatureId: string }
export interface ChooseOptionBody { choiceId: string }

export type GoalKind = 'story' | 'side' | 'daily' | 'weekly' | 'achievement';
export type GoalTopic = 'combat' | 'explore' | 'collect' | 'tower' | 'bond' | 'raise';
export interface GoalView {
  id: string; kind: GoalKind; topic: GoalTopic; title: string; text: string; progress: number; target: number;
  reward: Partial<Balances>; titleReward: string | null; state: 'active' | 'ready' | 'claimed';
  // A Familiar that joins when this is claimed
  familiar: { name: string; sprite: string } | null;
  // Step of a longer achievement
  step: { at: number; of: number } | null;
}
export interface TitleView { id: string; name: string }
export interface JournalView { goals: GoalView[]; dailyEndsAt: string; weeklyEndsAt: string; titles: TitleView[]; titleId: string | null }
export interface ClaimBody { goalId: string }
export interface ClaimResult { journal: JournalView; balances: Partial<Balances>; familiar: CreatureView | null }
export interface TitleBody { titleId: string | null }

// Species stay null until first met. Family is the id of its youngest form
export type AlmanacChapterId = Element | 'warden' | 'sleeper';
export type KnowledgeLevel = 0 | 1 | 2 | 3 | 4;
export interface AlmanacEntry {
  id: number; chapter: AlmanacChapterId; family: number; state: 'unknown' | 'met' | 'befriended'; species: SpeciesView | null;
  knowledge: KnowledgeLevel; epithet: string | null; rumour: string;
  source: SpeciesSource;
  // Hollows where it comes young, told once it has been met
  places?: PlaceId[];
}
// Branches are only reached by evolving, mission kinds only by their story
// Parts only exist on the stage
export type SpeciesSource = 'wild' | 'branch' | 'mission' | 'warden' | 'sleeper' | 'part';
export interface AlmanacMilestone { at: number; reward: Partial<Balances>; state: 'active' | 'ready' | 'claimed' }
export interface AlmanacView { entries: AlmanacEntry[]; befriended: number; met: number; total: number; milestones: AlmanacMilestone[] }
export interface ClaimMilestoneBody { at: number }
export interface MilestoneResult { almanac: AlmanacView; balances: Partial<Balances> }

// Locked parts arrive as null, with how to open them in next
export interface AlmanacSecret { hint: string; text: string | null; opensAt: KnowledgeLevel }
export interface AlmanacBranch { id: number; from: number | null; state: AlmanacEntry['state']; species: SpeciesView | null; whisper: string | null; current: boolean }
export interface AlmanacPage {
  entry: AlmanacEntry;
  size: string | null; diet: string | null; habitat: string | null;
  // Hollows where it can be met, and whether it is ever drawn at all
  found: { places: { id: PlaceId; name: string }[]; text: string } | null;
  mastery: MasteryView | null;
  origin: string | null; nature: string | null; gift: string | null; growth: string | null;
  note: { name: string; portrait: string; text: string } | null;
  secrets: AlmanacSecret[];
  skills: { slot: SkillSlot; name: string; description: string; element: Element | null; target: SkillTarget; anyone?: boolean; cooldown: number; facts: FactView[] }[] | null;
  ultimate: UltimateView | null;
  trait: PassiveView | null; passive: PassiveView | null;
  family: AlmanacBranch[];
  // Id of the one the player owns, if any
  creatureId: string | null;
  // Read by a soulbound friend. Beasts have none
  bondPage: { hint: string; text: string | null } | null;
  knowledge: { level: KnowledgeLevel; name: string; next: { name: string; needs: { text: string; progress: number; target: number }[] } | null };
  previous: number | null; following: number | null;
}

export interface BoonView { id: string; name: string; description: string; count: number }
export interface TowerFloorView {
  floor: number; kind: 'normal' | 'elite' | 'boss'; theme: { name: string; text: string } | null; level: number; foes: FoesView;
  bossRule: { name: string; text: string } | null; firstReward: Partial<Balances> | null;
}
export interface TowerRunView {
  id: string; floor: number; rounds: number; inBattle: boolean; team: ExpeditionMemberView[];
  // Picks left counts the offers on the table
  boons: BoonView[]; offers: BoonView[]; picksLeft: number; next: TowerFloorView;
}
export interface TowerView {
  season: { id: string; endsAt: string }; best: number; seasonBest: number; checkpoints: number[];
  // The first floor behind each checkpoint
  doors: TowerFloorView[]; eliteEvery: number; bossEvery: number;
  milestones: { floor: number; reward: Partial<Balances>; reached: boolean }[]; run: TowerRunView | null;
}
export interface TowerStep { tower: TowerView; battle: BattleStep | null }
export interface StartTowerBody { creatureIds: string[]; floor: number }
export interface ChooseBoonBody { boonId: string }
export interface LeaderboardEntry { rank: number; username: string; title: string | null; flag: FlagView | null; floor: number; rounds: number; sprite: string | null; you: boolean }
export interface LeaderboardView { season: { id: string; endsAt: string }; entries: LeaderboardEntry[]; you: LeaderboardEntry | null }

export type DuelKind = 'ranked' | 'friendly';
export type DuelEnding = 'battle' | 'forfeit' | 'timeout' | 'left' | 'void';
export interface DuelistView { username: string; title: string | null; flag: FlagView | null; rating: number }
// Every duration is in milliseconds from now
export interface DuelView {
  id: string; kind: DuelKind; battle: BattleView; roundLimit: number; you: DuelistView; opponent: DuelistView;
  // False when the pair already met today
  counted: boolean;
  turnLeft: number | null; missesLeft: number;
  // Time an absent opponent still has
  opponentAway: number | null;
  result: { ending: DuelEnding; ratingChange: number } | null;
}
// Missed is the side whose turn ran out
export interface DuelStep { duel: DuelView; events: BattleEvent[]; missed: 0 | 1 | null; opening?: BattleView }
export interface CurrentDuelResponse { duel: DuelView | null }
export interface DuelInviteView { code: string; friend: string | null; expiresIn: number }
export interface DuelCallView { id: string; code: string; from: DuelistView; expiresIn: number }
export interface DuelLobbyView {
  rating: number; record: { wins: number; losses: number }; level: number; turnTime: number; roundLimit: number;
  prizes: { win: Partial<Balances>; loss: Partial<Balances> }; paidLeft: number; paidPerDay: number;
  // Time spent looking for an opponent
  searching: number | null; invite: DuelInviteView | null; calls: DuelCallView[];
}
export interface DuelTeamBody { creatureIds: string[] }
export interface InviteToDuelBody { creatureIds: string[]; friendshipId: string | null }
export interface JoinDuelBody { creatureIds: string[]; code: string }

export interface FriendView extends DuelistView { id: string; trainerLevel: number; status: 'online' | 'dueling' | 'offline' }
export interface FriendRequestView { id: string; username: string; title: string | null }
export interface FriendsView { friends: FriendView[]; received: FriendRequestView[]; sent: FriendRequestView[] }
export interface AddFriendBody { username: string }

// Changed asks the browser to load that part again
export type LiveEvent =
  | { t: 'ready' }
  | { t: 'duel'; step: DuelStep }
  | { t: 'changed'; what: 'friends' | 'lobby' }
  // The harbour office changed something. Leave means signed out, with the reason
  | { t: 'office'; text: string | null; next: 'stay' | 'reload' | 'leave' }
  | { t: 'replaced' };
