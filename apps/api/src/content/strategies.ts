import type { AxisId, CommandId, Stance, StrategyId } from '@hollowtide/contracts';

export type JobId = 'front' | 'healer' | 'hitter' | 'opener' | 'helper' | 'grinder' | 'starter' | 'closer' | 'caller' | 'lover' | 'jailer' | 'weakener' | 'drummer' | 'soloist' | 'keeper' | 'breaker';
export type Lean = AxisId | 'links' | 'weather' | 'evenness';
// Somebody at work, with the ability that does it. Suits says that it really is their work
export interface Part { name: string; move: string; ultimate: string; suits: boolean }
type Say = (one: Part, two: Part, three: Part) => string;
interface Step { of: 0 | 1 | 2; say: Say }
export interface StrategyDef {
  id: StrategyId; name: string; idea: string;
  // Without the first one it does not work
  jobs: [JobId, JobId, JobId]; titles: [string, string, string];
  // Three steps, and the job each of them is about
  plan: [Step, Step, Step];
  // What to do without the first one, and what is missing then
  without: { step: string; lacks: string };
  leans: Partial<Record<Lean, number>>;
  // Whom it cannot stand, and who would help against that
  beatenBy: { text: string; bring: JobId };
  // What it costs to play it
  price: string;
  // Why somebody would want it now
  pitch: { fits: string; bold: string };
  stance: Stance; commands: { id: CommandId; why: string }[];
}

export const STRATEGIES: StrategyDef[] = [
  {
    id: 'balanced', name: 'Even Keel', idea: 'One of each role, few holes', jobs: ['front', 'hitter', 'healer'], titles: ['Stands in front', 'Does the hitting', 'Keeps them up'], leans: { evenness: 0.8 }, stance: 'balanced',
    plan: [
      { of: 0, say: (front) => `${front.name} goes in front with ${front.move}, so the others can work.` },
      { of: 1, say: (_, hitter) => `${hitter.name} stays on one foe until it falls. ${hitter.move} first, whenever it is ready.` },
      { of: 2, say: (_, __, healer) => `${healer.name} keeps ${healer.move} for whoever is below half. Not sooner.` },
    ],
    without: { step: 'Let whoever has the most health take the first hits.', lacks: 'Nobody here stands in front.' },
    beatenBy: { text: 'Anybody who does one thing much better than you do three', bring: 'hitter' },
    price: 'It does nothing badly, and nothing better than the others do.',
    pitch: { fits: 'Nothing here should surprise it.', bold: 'Sometimes the plain answer is the brave one.' },
    commands: [
      { id: 'mend', why: 'For the one round that goes wrong.' }, { id: 'brace', why: 'When all of them look at the same friend.' }, { id: 'gap', why: 'Breaks a Guard that will not give.' },
      { id: 'notYet', why: 'A crew of three jobs needs all three.' },
    ],
  },
  {
    id: 'burst', name: 'First Light', idea: 'Win before round three', jobs: ['opener', 'opener', 'helper'], titles: ['Strikes first', 'Strikes right after', 'Sharpens the others'], leans: { burst: 0.85 }, stance: 'aggressive',
    plan: [
      { of: 2, say: (_, __, helper) => `The first round belongs to ${helper.name}: ${helper.move}, and then out of the way.` },
      { of: 0, say: (first, second) => `${first.name} opens with ${first.move}, ${second.name} follows with ${second.move}. Same foe, the softest one.` },
      { of: 0, say: (first) => `Whatever still stands in round three gets ${first.ultimate}. There is no plan for round six.` },
    ],
    without: { step: 'Hit the softest foe with everything, at once.', lacks: 'Nobody here hits hard enough at the start.' },
    beatenBy: { text: 'Whoever simply stands there. Three in the way outlast it', bring: 'grinder' },
    price: 'If somebody still stands after three rounds, it has little left to say.',
    pitch: { fits: 'They will not have time to do much.', bold: 'Over before the kettle boils, one way or the other.' },
    commands: [
      { id: 'press', why: 'In round one, before anybody has thought about it.' }, { id: 'allHands', why: 'Everybody at once. That is the whole idea.' },
      { id: 'gap', why: 'The first blow finds the weak spot, whatever the element.' }, { id: 'comeAbout', why: 'All three before a single foe has moved.' },
    ],
  },
  {
    id: 'sustain', name: 'Long Haul', idea: 'Never fall, never hurry', jobs: ['healer', 'front', 'grinder'], titles: ['Keeps them up', 'Stands in front', 'Wears them down'], leans: { staying: 0.85 }, stance: 'defensive',
    plan: [
      { of: 1, say: (_, front) => `${front.name} takes what comes, with ${front.move} in between.` },
      { of: 0, say: (healer) => `${healer.name} uses ${healer.move} early rather than late.` },
      { of: 2, say: (_, __, grinder) => `${grinder.name} keeps at it with ${grinder.move}. From round eight every hit weighs more, so be nearly done by then.` },
    ],
    without: { step: 'Guard more often than feels right.', lacks: 'Nobody here can keep the others up.' },
    beatenBy: { text: 'Whoever mends as fast as it hurts', bring: 'hitter' },
    price: 'Nothing falls quickly here. Bring patience.',
    pitch: { fits: 'What they do hurts less than what you mend.', bold: 'Nobody has ever been bored to death. You could be the first to try.' },
    commands: [
      { id: 'mend', why: 'One more heal, on whoever needs it most.' }, { id: 'brace', why: 'Buys a round in which nobody has to hurry.' }, { id: 'notYet', why: 'A long way does not end with one fall.' },
    ],
  },
  {
    id: 'combo', name: 'Chain Work', idea: 'One leaves it, another sets it off', jobs: ['starter', 'closer', 'hitter'], titles: ['Leaves something', 'Sets it off', 'Finishes the rest'], leans: { links: 0.8 }, stance: 'aggressive',
    plan: [
      { of: 0, say: (starter) => `${starter.name} begins with ${starter.move}, and leaves something behind.` },
      { of: 1, say: (_, closer) => `${closer.name} goes for the same foe with ${closer.move}. That is where it pays.` },
      { of: 2, say: (_, __, third) => `${third.name} finishes what is left with ${third.move}, and you begin again.` },
    ],
    without: { step: 'Everybody on the same foe, one after another.', lacks: 'Nobody here leaves anything that another could set off.' },
    beatenBy: { text: 'Whoever cures itself, or wakes the sky that puts it out', bring: 'keeper' },
    price: 'It takes two for every good blow. Out of order, it is half as much.',
    pitch: { fits: 'One leaves it, the next one sets it off, and they stand in the middle.', bold: 'It only works in the right order. When it does, you will want to tell somebody.' },
    commands: [
      { id: 'comeAbout', why: 'Puts the second half right behind the first.' }, { id: 'press', why: 'Say it just before it goes off.' }, { id: 'gap', why: 'When what you left is not enough by itself.' },
      { id: 'allHands', why: 'Three more hits while the foe still carries it.' },
    ],
  },
  {
    id: 'weather', name: 'Own Weather', idea: 'Bring the sky you like', jobs: ['caller', 'lover', 'lover'], titles: ['Brings the sky', 'At home in it', 'Waits for the same sky'], leans: { weather: 0.8 }, stance: 'balanced',
    plan: [
      { of: 0, say: (caller) => `${caller.name} turns the sky first, with ${caller.move}.` },
      { of: 0, say: (_, first, second) => (first.suits && second.suits ? `Then ${first.move} and ${second.move} belong to it. Four rounds, use every one.`
        : first.suits || second.suits ? `Then ${(first.suits ? first : second).move} belongs to it. Four rounds, use every one.` : 'It lasts four rounds. Use every one.') },
      { of: 0, say: (caller) => `When it clears, hold back what is ready until ${caller.name} brings it again.` },
    ],
    without: { step: 'Wait for weather that suits you, until somebody here can bring it.', lacks: 'Nobody here can turn the sky.' },
    beatenBy: { text: 'Whoever brings a sky of their own', bring: 'keeper' },
    price: 'Under somebody else\'s sky it is an ordinary crew.',
    pitch: { fits: 'Your sky, your rules.', bold: 'Four rounds of your own weather. Make something of it.' },
    commands: [
      { id: 'comeAbout', why: 'The sky is back sooner.' }, { id: 'press', why: 'Best while the weather is yours.' }, { id: 'brace', why: 'For the round in which you wait for the clouds.' }, { id: 'gap', why: 'When the sky alone does not do it.' },
    ],
  },
  {
    id: 'control', name: 'Not Your Turn', idea: 'They never get to play', jobs: ['jailer', 'weakener', 'hitter'], titles: ['Takes their turns', 'Takes their strength', 'Works in peace'], leans: { control: 0.8 }, stance: 'balanced',
    plan: [
      { of: 0, say: (jailer) => `${jailer.name} aims ${jailer.move} at whoever hits hardest.` },
      { of: 1, say: (_, weakener) => `${weakener.name} looks after the next one with ${weakener.move}.` },
      { of: 2, say: (_, __, hitter) => `${hitter.name} has all the quiet it needs. ${hitter.move}, one foe at a time.` },
    ],
    without: { step: 'Aim at whoever is about to do the worst thing.', lacks: 'Nobody here can take a turn away from a foe.' },
    beatenBy: { text: 'The great ones, who do not let anybody hold them for long', bring: 'breaker' },
    price: 'What it holds, it does not hurt. That takes a while.',
    pitch: { fits: 'Half of what they planned will not happen.', bold: 'They will complain about this one.' },
    commands: [
      { id: 'toll', why: 'One more foe that has to wait.' }, { id: 'brace', why: 'For the one that got away from you.' }, { id: 'gap', why: 'A broken Guard is a lost turn too.' }, { id: 'press', why: 'When nobody over there can answer.' },
    ],
  },
  {
    id: 'ultimate', name: 'Full Bar', idea: 'Everything for the next ultimate', jobs: ['drummer', 'soloist', 'keeper'], titles: ['Fills the bar', 'Spends the bar', 'Buys the time'], leans: { momentum: 0.8 }, stance: 'balanced',
    plan: [
      { of: 0, say: (drummer) => `${drummer.name} fills the bar with ${drummer.move}. That comes before everything else.` },
      { of: 2, say: (_, __, keeper) => `${keeper.name} buys the time, with ${keeper.move}.` },
      { of: 1, say: (_, soloist) => `The bar is full: ${soloist.name}, ${soloist.ultimate}. Then from the beginning.` },
    ],
    without: { step: 'Hit weak spots and set things off. Both fill the bar.', lacks: 'Nobody here fills the bar faster than the fight does.' },
    beatenBy: { text: 'Whoever empties your bar, and whoever is faster than it fills', bring: 'opener' },
    price: 'Until the bar is full, it is an ordinary crew.',
    pitch: { fits: 'Long enough to fill the bar twice.', bold: 'Two dull rounds for one that nobody forgets.' },
    commands: [
      { id: 'turnTide', why: 'A third of a bar, for the asking.' }, { id: 'brace', why: 'Nobody may fall before the bar is full.' }, { id: 'press', why: 'In the same breath as the ultimate.' }, { id: 'mend', why: 'Keeps the one standing who spends it.' },
    ],
  },
  {
    id: 'slayer', name: 'Sleeper Watch', idea: 'One big thing, read well', jobs: ['breaker', 'keeper', 'front'], titles: ['Breaks the Guard', 'Puts them back together', 'Takes the heavy blow'], leans: { staying: 0.4, momentum: 0.2, control: 0.13 }, stance: 'boss',
    plan: [
      { of: 2, say: (_, __, front) => `Look at what it raises before anybody moves. The heavy blow is for ${front.name} and ${front.move}.` },
      { of: 1, say: (_, keeper) => `${keeper.name} puts back what got through, with ${keeper.move}.` },
      { of: 0, say: (breaker) => `${breaker.name} works on the Guard with ${breaker.move}. Once it reels, everybody hits.` },
    ],
    without: { step: 'Work on its Guard, a little every round.', lacks: 'Nobody here gets through a thick Guard.' },
    beatenBy: { text: 'Three small ones at once. It can only watch one', bring: 'opener' },
    price: 'Made for one foe. Three of them are two too many.',
    pitch: { fits: 'One big thing deserves to be watched.', bold: 'Treat every one of them like something that should be asleep.' },
    commands: [
      { id: 'brace', why: 'For the blow it has been raising.' }, { id: 'gap', why: 'Goes at the Guard, whatever the element.' }, { id: 'allHands', why: 'The moment it reels.' }, { id: 'notYet', why: 'Great ones always take somebody down.' },
    ],
  },
];
export const strategyOf = (id: StrategyId) => STRATEGIES.find((strategy) => strategy.id === id)!;
