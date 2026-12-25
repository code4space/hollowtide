import type { PlaceKind } from './places'

export type Gait = 'hop' | 'trot' | 'glide' | 'heavy'
// How a quirk looks, see poses.ts
export type Show = 'polish' | 'whistle' | 'doze' | 'box' | 'sing' | 'bow' | 'watch' | 'glow' | 'puff' | 'splash' | 'spin' | 'shake' | 'still' | 'nibble' | 'dash'
export type Mark = 'heart' | 'note' | 'spark' | 'drop' | 'leaf' | 'snow' | 'puff' | 'sleep' | 'steam' | 'gleam'

export interface Habit {
  likes: readonly PlaceKind[]
  // 1 hardly moves, 5 cannot sit still
  pep: 1 | 2 | 3 | 4 | 5
  company: 'crowd' | 'few' | 'none'
  gait: Gait
  quirk: { at: PlaceKind | 'any'; show: Show; says: string }
  pet: { says: string; gives: Mark }
  // Burns or shines by itself after dark
  glow?: 'warm' | 'cold'
  nightly?: boolean
}

const habit = (
  likes: string, pep: Habit['pep'], company: Habit['company'], gait: Gait,
  [at, show, says]: readonly [PlaceKind | 'any', Show, string], [petted, gives]: readonly [string, Mark], more: Pick<Habit, 'glow' | 'nightly'> = {},
): Habit => ({ likes: likes.split(' ') as PlaceKind[], pep, company, gait, quirk: { at, show, says }, pet: { says: petted, gives }, ...more })

const [warm, cold, nightly] = [{ glow: 'warm' }, { glow: 'cold' }, { nightly: true }] as const

// Who they are, from the almanac. One line for each form.
export const HABITS: Record<string, Habit> = {
  brinepup: habit('pool plank fire', 3, 'crowd', 'hop', ['pool', 'polish', 'Polishing its shell'], ['Standing a little taller', 'heart']),
  brinehelm: habit('pool plank open', 3, 'few', 'hop', ['pool', 'bow', 'Saluting its reflection'], ['Did not enjoy "sweet"', 'gleam']),
  maelshield: habit('edge plank open', 2, 'crowd', 'heavy', ['edge', 'still', 'Declined the chair, thank you'], ['Finds this irregular', 'drop']),
  buccanotter: habit('plank top edge', 4, 'few', 'hop', ['plank', 'bow', 'Bowing to half of you'], ['Has your buttons now', 'gleam']),
  dewmote: habit('pool shade net', 1, 'crowd', 'glide', ['pool', 'doze', 'Fast asleep, patting the water'], ['Patting you back, asleep', 'drop']),
  medusong: habit('pool edge shade', 2, 'few', 'glide', ['edge', 'sing', 'Rehearsing for midnight'], ['Would like to be braided', 'note'], { ...cold, ...nightly }),
  strandelope: habit('edge pool open', 2, 'none', 'trot', ['pool', 'watch', 'Looking where you will be'], ['Knew you would do that', 'drop']),

  cinderkid: habit('fire top open', 5, 'crowd', 'hop', ['any', 'box', 'Knocking on it, to be sure'], ['Fetched you a burnt stick', 'spark'], warm),
  slagbuck: habit('fire stone open', 4, 'none', 'trot', ['any', 'box', 'Arguing with its shadow'], ['Allows it, this once', 'spark'], warm),
  forgehorn: habit('fire shade open', 1, 'few', 'heavy', ['fire', 'doze', "Lying in everybody's way"], ['Holding still for good work', 'spark'], warm),
  blazehart: habit('open edge plank', 5, 'none', 'trot', ['any', 'dash', 'Leaving, and coming back'], ['Stayed for a whole breath', 'spark'], warm),
  kettlewren: habit('kettle fire top', 4, 'crowd', 'hop', ['kettle', 'whistle', 'Whistling for the late ones'], ['Poured you a cup, not full', 'steam']),
  samovulture: habit('fire top stone', 2, 'few', 'heavy', ['fire', 'whistle', 'Simmering, and asking after you'], ['Thinks you look tired', 'steam']),
  kilnadillo: habit('fire shade net', 1, 'crowd', 'heavy', ['fire', 'doze', 'Baking gently, asleep'], ['A heap of bricks purrs', 'steam'], warm),

  thimbloom: habit('shade top stone', 2, 'few', 'hop', ['any', 'still', 'Balancing its cup of dew'], ['Saved you a drop', 'leaf']),
  brambloom: habit('open stone fire', 4, 'crowd', 'hop', ['any', 'shake', 'Shaking out petals'], ['Forgot the thorns again', 'leaf']),
  hedgerow: habit('stone shade fire', 1, 'crowd', 'heavy', ['any', 'watch', 'Counting who is out late'], ['Its gate swings open', 'leaf'], warm),
  briarmour: habit('edge plank open', 2, 'none', 'heavy', ['plank', 'still', 'Standing guard, nobody asked'], ['Has to look at something', 'leaf']),
  sporrow: habit('top plank stone', 5, 'crowd', 'hop', ['any', 'puff', 'Shouting at something large'], ['Too enormous for this', 'puff']),
  toadstork: habit('pool stone edge', 2, 'none', 'heavy', ['pool', 'still', 'Thinking about prices'], ['That one was free', 'puff']),
  mangrave: habit('pool shade edge', 1, 'few', 'heavy', ['any', 'still', 'Listening, a root at a time'], ['Leans in slightly', 'leaf'], warm),

  kitelet: habit('open edge plank', 5, 'crowd', 'glide', ['any', 'spin', 'Looping, because you looked'], ['Looped into a wall', 'gleam']),
  gustray: habit('edge plank top', 4, 'few', 'glide', ['edge', 'bow', 'Stretching where you can see'], ['Blames the sun', 'gleam']),
  stormanta: habit('edge top open', 2, 'few', 'glide', ['edge', 'watch', 'Rumbling at the horizon'], ['Dipped a wing to you', 'spark']),
  auroray: habit('edge pool open', 1, 'few', 'glide', ['any', 'glow', 'Hanging there, sorry about it'], ['You forgot what you wanted', 'gleam'], { ...cold, ...nightly }),
  cumulamb: habit('shade fire net', 2, 'crowd', 'hop', ['any', 'still', 'Leaning on the air next to you'], ['Hiccuped, it is proud of you', 'drop']),
  nimbaram: habit('pool open edge', 2, 'few', 'heavy', ['pool', 'splash', 'Raining on the pool, by appointment'], ['A light shower, in thanks', 'drop']),
  bellowhale: habit('fire edge open', 2, 'crowd', 'glide', ['fire', 'puff', 'Trying not to blow it out'], ['Breathes out for you', 'steam']),

  cairnlet: habit('stone pool shade', 2, 'few', 'hop', ['any', 'still', 'Holding its breath'], ['Blushes, wobbles', 'heart']),
  cairnox: habit('open plank stone', 1, 'few', 'heavy', ['any', 'still', 'Deciding where to put it'], ['Proud of the moss', 'leaf']),
  dolmenace: habit('plank edge open', 1, 'few', 'heavy', ['plank', 'still', 'Being a door'], ['You may pass', 'gleam']),
  mosshenge: habit('stone open shade', 1, 'crowd', 'heavy', ['stone', 'doze', 'Listening, eyes nearly closed'], ['A white flower opens', 'leaf']),
  quarrat: habit('top net shade', 5, 'crowd', 'hop', ['top', 'nibble', 'Testing the crate for cracks'], ['Checked your boots too', 'gleam']),
  cragnaw: habit('top shade fire', 3, 'few', 'heavy', ['shade', 'watch', 'Checking the roof first'], ['Mind your head', 'spark']),
  amethowl: habit('top edge stone', 1, 'none', 'heavy', ['top', 'watch', 'Still considering your question'], ['Will answer on Thursday', 'gleam'], nightly),

  hopfuse: habit('open plank stone', 5, 'crowd', 'hop', ['any', 'dash', 'Already somewhere else'], ['Said goodbye slowly', 'spark']),
  jackafuse: habit('open edge plank', 5, 'few', 'hop', ['any', 'dash', 'Racing to the other end'], ['Won that, by its count', 'spark']),
  thunderjack: habit('edge open stone', 2, 'crowd', 'heavy', ['edge', 'watch', 'Waiting for weather'], ['Your hair got big', 'spark']),
  shortfuse: habit('stone plank edge', 3, 'none', 'hop', ['any', 'watch', 'Checking which way the wind blows'], ['Gave you a small hot thing', 'spark'], warm),
  filabee: habit('top shade open', 4, 'crowd', 'glide', ['any', 'glow', 'Humming at the right pitch'], ['Bright enough to read by', 'gleam'], warm),
  regalamp: habit('shade top stone', 2, 'few', 'glide', ['any', 'glow', 'One light on for whoever is late'], ['Remembers your birthday', 'gleam'], warm),
  coilossus: habit('plank open stone', 1, 'few', 'heavy', ['any', 'still', 'Holding still until told'], ['Has your keys, polished', 'spark']),

  erminkle: habit('shade fire top', 4, 'few', 'hop', ['any', 'bow', 'Bowing, and rolling over'], ['Apologises to the curtains', 'snow']),
  erminence: habit('plank shade open', 2, 'few', 'heavy', ['plank', 'bow', 'Checking the list'], ['You are on the list', 'snow']),
  rimeregent: habit('edge stone shade', 1, 'few', 'heavy', ['any', 'still', 'Counting everyone, twice'], ['Would like you to wipe your feet', 'snow']),
  stoatiletto: habit('top shade edge', 3, 'none', 'hop', ['shade', 'still', 'Standing in a borrowed shadow'], ['Did up your button', 'snow'], nightly),
  yaklet: habit('fire shade open', 3, 'crowd', 'hop', ['any', 'nibble', 'Walked into it, saying sorry'], ['There is a calf in here', 'snow']),
  shiveryak: habit('edge open stone', 1, 'crowd', 'heavy', ['edge', 'still', 'Keeping the wind off'], ['Moved half a step for you', 'snow']),
  borealynx: habit('top stone edge', 1, 'none', 'trot', ['top', 'doze', 'Ignoring everyone, from above'], ['You are furniture it likes', 'gleam'], cold),

  nudibrat: habit('pool open net', 5, 'crowd', 'hop', ['any', 'bow', 'Sticking its tongue out'], ['Ruder now, it likes you', 'puff']),
  nudibrute: habit('open pool plank', 3, 'few', 'heavy', ['any', 'box', 'Posing for a portrait'], ['Mind the frill', 'puff']),
  nudibaron: habit('pool shade stone', 2, 'crowd', 'heavy', ['pool', 'polish', 'Admiring a whole cape'], ['"My dear old friend"', 'puff']),
  nudibastion: habit('pool open stone', 1, 'crowd', 'heavy', ['pool', 'still', 'Taking in one more lodger'], ['A little window lights up', 'drop']),
  tonicat: habit('shade fire net', 2, 'few', 'hop', ['net', 'doze', 'Sitting on the part that hurts'], ['Looked at your tongue', 'heart']),
  apothecat: habit('shade top fire', 2, 'few', 'heavy', ['shade', 'nibble', 'Grinding something bitter'], ['Reaches for the big spoon', 'puff']),
  bogre: habit('net pool shade', 1, 'crowd', 'heavy', ['net', 'doze', 'Asleep in the net pile'], ['Apologised to the net', 'heart']),

  mopewing: habit('shade fire top', 1, 'few', 'glide', ['fire', 'still', 'Sighing. It is fine.'], ['Suspicious of being cheered up', 'heart'], nightly),
  dolemoth: habit('fire shade stone', 1, 'few', 'glide', ['fire', 'still', 'Holding a cup until it is cold'], ['Asks after your grandmother', 'heart'], nightly),
  requimoth: habit('edge top stone', 2, 'few', 'glide', ['edge', 'sing', 'Tuning. This takes an hour.'], ['Begins the verse again', 'note'], nightly),
  lullamoth: habit('shade net fire', 1, 'crowd', 'glide', ['any', 'glow', 'Moving the light further off'], ['Just rest your eyes', 'sleep'], { ...warm, ...nightly }),
  lurelet: habit('shade fire edge', 3, 'crowd', 'glide', ['shade', 'glow', 'Showing a lantern its lamp'], ['So pleased that it bit you', 'heart'], { ...cold, ...nightly }),
  anglurk: habit('pool shade edge', 1, 'few', 'glide', ['any', 'glow', 'Doing all the voices'], ['The pink one is shy', 'gleam'], { ...cold, ...nightly }),
  hollowulf: habit('edge plank fire', 3, 'crowd', 'trot', ['edge', 'watch', 'Walking where the sea was'], ['Counted you. All here.', 'gleam'], { ...cold, ...nightly }),

  lampinch: habit('pool shade plank', 2, 'few', 'hop', ['any', 'polish', 'Polishing the inside of the glass'], ['Waved, then hid', 'gleam'], warm),
  lampincer: habit('plank edge pool', 2, 'few', 'heavy', ['plank', 'polish', 'Retying a bad knot'], ['Keep to the left, please', 'gleam'], warm),
  pharoclaw: habit('edge plank open', 1, 'few', 'heavy', ['edge', 'glow', 'Awake, so you need not be'], ['Wipe your feet first', 'gleam'], { ...warm, ...nightly }),
  wreckluse: habit('edge open stone', 1, 'none', 'heavy', ['edge', 'still', 'Keeping its lantern covered'], ['Uncovers the light a little', 'gleam'], { ...cold, ...nightly }),
  prismite: habit('stone open fire', 5, 'crowd', 'hop', ['any', 'box', 'Shadow boxing, badly in time'], ['Both fists up, smiling', 'gleam']),
  prismantis: habit('stone open edge', 4, 'few', 'heavy', ['stone', 'box', 'And one, and two, and down'], ['Straightened your elbow', 'gleam']),
  halcyora: habit('top plank edge', 4, 'crowd', 'hop', ['top', 'sing', 'Singing the weather better'], ['A forecast you did not ask for', 'note'], warm),
}

const STRANGER = habit('open fire stone', 3, 'few', 'hop', ['any', 'watch', 'Getting used to the place'], ['Not sure about you yet', 'heart'])

// Temperament bends the habits of the family
const TEMPERS: Record<string, (habit: Habit) => Partial<Habit>> = {
  fierce: ({ pep }) => ({ pep: livelier(pep, 1) }),
  stout: ({ pep, likes }) => ({ pep: livelier(pep, -1), likes: withFirst('fire', likes) }),
  fleet: ({ pep }) => ({ pep: livelier(pep, 2) }),
  hale: () => ({ company: 'crowd' }),
  sly: ({ likes }) => ({ company: 'none', likes: withFirst('shade', likes) }),
  stern: ({ pep }) => ({ pep: livelier(pep, -1), company: 'few' }),
  wild: ({ pep, likes }) => ({ pep: livelier(pep, 1), likes: withFirst('open', likes) }),
}
const livelier = (pep: Habit['pep'], by: number) => Math.min(5, Math.max(1, pep + by)) as Habit['pep']
// The favourite stays first
const withFirst = (place: PlaceKind, [favourite, ...rest]: readonly PlaceKind[]) => [...new Set([favourite!, place, ...rest])]

export function habitOf(sprite: string, temperament = 'even'): Habit {
  const own = HABITS[sprite] ?? STRANGER
  return { ...own, ...TEMPERS[temperament]?.(own) }
}
