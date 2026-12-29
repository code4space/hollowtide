export const TRACKS = [
  'title', 'harbor', 'cove', 'drybell', 'lanternmire', 'kiln', 'vane', 'stillwater',
  'battle', 'rival', 'warden', 'finale', 'tower',
  'undertow',
  'harrowhull',
  'axolullaby',
  'tempesteel',
  'fugurnace',
  'horologgerhead',
  'stair', 'orrery',
] as const

export const INTERFACE = ['hover', 'press', 'open', 'shut', 'unlock', 'teamIn', 'teamOut', 'sortTurn'] as const
export const CAPTAIN = [
  'command', 'commandPress', 'commandBrace', 'commandMend', 'commandGap', 'commandToll', 'commandNotYet', 'commandAllHands', 'commandComeAbout', 'commandTurnTide',
  'resolve', 'chain2', 'chain3', 'chain4', 'summonIn', 'summonAct', 'summonOut', 'revive', 'waveFull', 'ultCall', 'ultRise', 'ultStrike',
] as const
export const SHORE = ['baitDown', 'ringPerfect', 'ringGood', 'ringMiss', 'ringEarly', 'ringLate', 'ringPatient', 'ringStartle', 'lure', 'slipAway', 'trailFound'] as const
/** Only heard where somebody is caught, and only prepared there. */
export const CATCHING_JINGLES = ['joinStars', 'joinMoon', 'joinTide'] as const satisfies readonly (typeof JINGLES)[number][]
export const CATCHING = [
  'ringHold', 'ringMend', 'ringWhole', 'versePause', 'waiting', 'sniffs', 'grassStep', 'hintRare', 'hintEpic', 'hintLegend', 'hintLast',
  'joinRise', 'joinSmall', 'joinFine', 'joinBright', 'joinRare', 'joinBurst', 'starFall', 'moonRise', 'moonBreak', 'eyesOpen', 'tideReturn',
  'plateDown', 'starSet', 'stampNew', 'partSoft', 'grownUp',
] as const
/** Two hollows further out. Which sound tells what stands in `hollows.ts`. */
export const STAIR = ['stairCall', 'stairLamp', 'stairStep', 'stairRare', 'stairEpic', 'stairLegend', 'stairLast', 'stairLit', 'stairGone'] as const
export const ORRERY = ['orreryCall', 'orreryGear', 'orreryRing', 'orreryRare', 'orreryEpic', 'orreryLegend', 'orreryLast', 'orreryWhole', 'orreryGone', 'lensTurn'] as const
export const MATE = ['mateTakes', 'mateGives', 'mateCalls', 'mateNotices'] as const
export const GROWING = ['rankCoin', 'newTouch', 'mastery', 'starLit', 'radiant', 'familyRank'] as const
export const TRIALS = ['stillWater', 'reflection', 'vowKept', 'vowBroken'] as const
/** Trying a team out, and keeping it. */
export const PLANS = ['diceRoll', 'chalkTally', 'lineupKept', 'waxSeal'] as const
/** Changes into the sixth tier and up. */
export const RITES = ['greatLight', 'greatLand', 'riteRotinoo', 'riteTelescopard', 'riteNyumbra'] as const
/** The Tide Mill. The wheel is a loop that follows its pace. */
export const MILL = [
  'millWheel', 'millRest', 'millOff', 'millHome', 'millCount', 'millMended', 'pageDamp', 'murmur', 'beamHum', 'oilCan', 'grumble', 'echoIn',
] as const
export const DEFEATS = [
  'defeatDissolve', 'defeatBurnOut', 'defeatWilt', 'defeatBlowAway', 'defeatCrumble', 'defeatShortOut', 'defeatShatter',
  'defeatMelt', 'defeatFade', 'defeatLightOut', 'defeatDeflate', 'defeatTopple', 'defeatCurlUp', 'defeatUnravel',
] as const

/** Skills that sound like themselves, not like their element. */
export const SKILLS = [
  'skillBothEnds', 'skillNightShift', 'skillBigBreath', 'skillLetItGo', 'skillCastOff', 'skillReelIn', 'skillAMinuteAgo', 'skillTeaAtFour',
  'skillPotOfTheDay', 'skillInkTheWindows',
] as const

// Great beasts, each with sounds of its own
export const SHARED_SLEEPER_SOUNDS = ['sleeperTell', 'sleeperAnswered'] as const
export const HARROW_SOUNDS = [
  'harrowStirs', 'harrowRoar', 'harrowBreaks', 'harrowAnchorUp', 'harrowAnchorFalls', 'harrowAnchorSticks', 'harrowGropes', 'harrowGrips', 'harrowPulls', 'harrowSeaReturns', 'harrowSleeps',
] as const
export const LULL_SOUNDS = [
  'lullWater', 'lullLamps', 'lullRises', 'lullHum', 'lullLampOn', 'lullLampOut', 'lullYawns', 'lullGoodNight', 'lullLosesTune', 'lullHush', 'lullGrows',
  'lullTailRises', 'lullTailFalls', 'lullSaysBack', 'lullDrowses', 'lullDreams', 'lullSinks', 'lullStandsUp', 'lullSettles', 'lullSleeps',
] as const
export const TEMPEST_SOUNDS = [
  'tempestStirs', 'tempestRoar', 'tempestCalls', 'tempestGathers', 'tempestSkyFalls', 'tempestUp', 'tempestHush', 'tempestTail', 'tempestBreath', 'tempestBolt', 'tempestMoves', 'tempestFound', 'tempestPiano', 'tempestSleeps',
] as const
export const FURNACE_SOUNDS = [
  'furnaceStirs', 'furnaceYawns', 'furnaceBreaks', 'furnaceRoar', 'furnaceHatOff', 'furnaceBoils', 'furnaceSpits', 'furnaceDamper', 'furnaceInhales', 'furnaceHolds', 'furnaceStorm', 'furnaceTaut', 'furnacePop', 'furnaceThump',
  'furnaceBlows', 'furnaceCloses', 'furnaceCools', 'furnaceSnaps', 'furnaceShatters', 'furnaceBreathesOut',
] as const
export const HORO_SOUNDS = [
  'horoStirs', 'horoOne', 'horoRoar', 'horoOpens', 'horoLetsGo', 'horoQuarter1', 'horoQuarter2', 'horoQuarter3', 'horoHandUp', 'horoStrikes', 'horoWhirls', 'horoSets',
  'horoChokes', 'horoSprings', 'horoWinds', 'horoHeaves', 'horoSlaps', 'horoGrinds', 'horoStroke', 'horoTwelfth', 'horoSleeps',
] as const
export const SLEEPER_SOUNDS = [...SHARED_SLEEPER_SOUNDS, ...HARROW_SOUNDS, ...LULL_SOUNDS, ...FURNACE_SOUNDS, ...TEMPEST_SOUNDS, ...HORO_SOUNDS] as const

/** What a blow weighs, what it is made of, and what it does to a Guard. */
export const BLOWS = [
  'blowGraze', 'blowSolid', 'blowHeavy', 'blowCrush',
  'strikeTide', 'strikeEmber', 'strikeBloom', 'strikeGale', 'strikeStone', 'strikeSpark', 'strikeFrost', 'strikeVenom', 'strikeGloom', 'strikeLumen',
  'ward', 'guardChip', 'guardBreak', 'swingLight', 'swingHeavy', 'lowHealth',
  'quirkShout', 'quirkGrow', 'quirkSpill', 'quirkRun', 'quirkCopy', 'quirkStep',
] as const

export const SOUNDS = [
  ...INTERFACE, ...CAPTAIN, ...SHORE, ...CATCHING, ...STAIR, ...ORRERY, ...MATE, ...GROWING, ...TRIALS, ...PLANS, ...RITES, ...MILL, ...DEFEATS, ...SKILLS, ...BLOWS, ...SLEEPER_SOUNDS,
  'click', 'tick', 'select', 'notify', 'faint', 'hit', 'lose', 'win', 'evolve', 'heal', 'roar', 'grow',
  'crit', 'weak', 'resist', 'miss', 'barrier', 'shatter', 'buff', 'debuff', 'status',
  'charmThrow', 'charmShake', 'caught', 'escape', 'reward', 'levelUp', 'claim', 'page', 'step',
  'bell', 'wind', 'wave',
  'castTide', 'castEmber', 'castBloom', 'castGale', 'castStone',
  'castSpark', 'castFrost', 'castVenom', 'castGloom', 'castLumen',
  'stepHop', 'stepTrot', 'stepGlide', 'stepHeavy',
  'munch', 'pet', 'purr', 'toss', 'gift', 'wish', 'affinity',
  'dig', 'splash', 'find', 'lamp', 'flower', 'shell',
  'summon', 'reeds', 'climb', 'riser', 'omenRare', 'omenEpic', 'omenLegend', 'omenLast', 'heart', 'breath', 'drop',
  'helloPlain', 'helloFine', 'quake', 'airStep', 'boardWood', 'boardNight', 'boardBrass', 'boardTide', 'starFly', 'shards',
] as const

export const JINGLES = ['victory', 'defeat', 'caught', 'evolved', 'rankUp', 'unlocked', 'rare', 'epic', 'legend', 'ancient', 'joinStars', 'joinMoon', 'joinTide', 'evolvedGreat', 'trialPassed'] as const

/** Heard in one part of the game only, and only prepared there. */
export const PARTS = {
  catching: [...CATCHING, ...CATCHING_JINGLES],
  stair: STAIR,
  orrery: ORRERY,
  mill: [...MILL, 'familyRank'],
  growing: [...GROWING, 'echoIn'],
  trials: [...TRIALS, 'waxSeal', 'trialPassed'],
  rites: [...TRIALS, 'waxSeal', ...RITES, 'evolvedGreat'],
  plans: PLANS,
} as const

export const PLACES = ['harbor', 'cove', 'drybell', 'lanternmire', 'kiln', 'vane', 'stillwater', 'tower', 'undertow', 'mill', 'stair', 'orrery'] as const

export const TIDES = ['lanternNight', 'gullRaid', 'fogBell', 'marketDay', 'fallingStars'] as const

/** Small things that happen now and then in a place. */
export const MOMENTS = [
  'gull', 'hull', 'rope', 'farBell', 'buoyBell', 'drip', 'bird', 'windChime', 'sand', 'frog', 'owl', 'flutter', 'bubbles',
  'glassPing', 'ember', 'steam', 'hammer', 'vaneSqueak', 'cable', 'gust', 'groan', 'glassTone', 'pebbles', 'chain', 'whale',
  'lampChime', 'hummed', 'squawk', 'crate', 'fogBell', 'foghorn', 'coins', 'handbell', 'chatter', 'star',
  'shutter', 'sunkenBell', 'lampBreath', 'brassWind', 'gears', 'farThunder', 'lostTeeth',
] as const

export const CALLS = ['idle', 'happy', 'curious', 'sleepy', 'attack', 'skill', 'hurt', 'faint', 'grow'] as const
export const IDLES = 3

/** Sleepers with a voice. They never fall, they only sleep. */
export const SLEEPER_FORMS = ['harrowhull', 'axolullaby', 'fugurnace', 'tempesteel', 'horologgerhead'] as const

/** Every creature with a voice, by its art folder. */
export const FORMS = [
  'brinepup', 'brinehelm', 'maelshield', 'buccanotter', 'dewmote', 'medusong', 'strandelope', 'cupidkodok', 'tboy', 'buoyant',
  'cinderkid', 'slagbuck', 'forgehorn', 'blazehart', 'kettlewren', 'samovulture', 'kilnadillo', 'snuffox', 'vixtinguish',
  'thimbloom', 'brambloom', 'hedgerow', 'briarmour', 'sporrow', 'toadstork', 'mangrave', 'trumpetal', 'elephanfare', 'glasshush',
  'kitelet', 'gustray', 'stormanta', 'auroray', 'cumulamb', 'nimbaram', 'bellowhale', 'nyaminyut', 'nyumbra', 'nyamelody', 'parasquall', 'krakenopy',
  'cairnlet', 'cairnox', 'dolmenace', 'mosshenge', 'quarrat', 'cragnaw', 'amethowl', 'tumbleslate',
  'hopfuse', 'jackafuse', 'thunderjack', 'shortfuse', 'filabee', 'regalamp', 'coilossus', 'fizzard', 'finalizard',
  'erminkle', 'erminence', 'rimeregent', 'stoatiletto', 'yaklet', 'shiveryak', 'borealynx', 'floeling', 'floemperor',
  'nudibrat', 'nudibrute', 'nudibaron', 'nudibastion', 'tonicat', 'apothecat', 'bogre', 'threadle', 'loominous',
  'mopewing', 'dolemoth', 'requimoth', 'lullamoth', 'lurelet', 'anglurk', 'hollowulf',
  'lampinch', 'lampincer', 'pharoclaw', 'wreckluse', 'prismite', 'prismantis', 'halcyora',
  'inkeeper', 'insomnolotl', 'pufferglass', 'reelectric', 'tortock',
  'crumbino', 'rotinoo', 'chimlet', 'fumigator', 'capybarrow', 'aspicle', 'cobrrra', 'egretful', 'hibernaut', 'chinchillow', 'eiderdowager',
  'stingalong', 'scorpylon', 'monocalf', 'telescopard', 'dragonflute', 'astrolabrador', 'waddlet', 'mallardroit', 'jouley', 'wombattery',
  'tollgrim', 'murkmother', 'slagmaw', 'vanegloria', 'thalassar',
  ...SLEEPER_FORMS,
] as const

export type ScoreName = (typeof TRACKS)[number]
export type SoundName = (typeof SOUNDS)[number]
export type JingleName = (typeof JINGLES)[number]
export type GamePart = keyof typeof PARTS
export type Place = (typeof PLACES)[number]
export type Tide = (typeof TIDES)[number]
export type Scene = Place | Tide
export type MomentName = (typeof MOMENTS)[number]
export type Call = (typeof CALLS)[number]
export type Form = (typeof FORMS)[number]
