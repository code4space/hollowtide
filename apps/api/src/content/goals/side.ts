import type { Goal } from '../goals.js';

const REQUESTS: Omit<Goal, 'kind'>[] = [
  {
    // Always ready when the guide opens the Journal
    id: 'side-perrin-second', topic: 'collect', title: 'A Second Bowl', measure: ({ kin }) => kin.length, target: 2,
    text: 'Perrin has put out a second bowl and will not say who it is for. Have 2 kinds of driftkin with you.',
    reward: { draw: 3, reed: 5, dust: 25, plum: 1, kelp: 1 },
  },
  {
    id: 'side-perrin-umbrella', topic: 'combat', title: 'The Good Umbrella', measure: 'shielded', target: 300,
    text: 'Perrin says the trick with an umbrella is to open it before the wave. Defend, or use a skill that shields, until your barriers add up to 300.',
    reward: { draw: 2, shell: 3, dust: 35, shard: 3 },
  },
  {
    id: 'side-juno-guards', topic: 'combat', title: 'Crack First, Then Hit', measure: 'guardsBroken', target: 3,
    text: 'A note in smudged ink: "You all hit hardest when it matters least. Use what they are weak to. J. Sable." Break 3 guards.',
    reward: { draw: 2, shell: 3, dust: 35, shard: 8 },
  },
  {
    id: 'side-moth-finisher', topic: 'combat', title: 'Do the Loud One', measure: 'finishers', target: 2,
    text: 'Moth wants something worth drawing on the gate. Fill Momentum to 100 and use an ultimate. Twice, because Moth blinked.',
    reward: { draw: 2, shell: 3, dust: 42, shard: 6 },
  },
  {
    id: 'side-odd-crew', topic: 'collect', title: 'Three Hooks', measure: ({ kin }) => new Set(kin.map(({ role }) => role)).size, target: 3,
    text: 'The harbour board has three coat hooks: Tanker, Combat, Support. Oddment cannot bear an empty hook. Befriend one of each.',
    reward: { draw: 3, reed: 4, shell: 1, dust: 25 },
  },
  {
    id: 'side-odd-buttons', topic: 'collect', title: 'Lost Buttons', measure: ({ kin }) => new Set(kin.flatMap(({ elements }) => elements)).size, target: 5,
    needs: 'story-drybell-camp',
    text: 'Oddment suspects the driftkin. Befriend 5 different elements, then check the fur, the feathers and the puddles for buttons.',
    reward: { draw: 3, shell: 3, pearl: 1, dust: 25 },
  },
  {
    id: 'side-odd-secret', topic: 'explore', title: 'A Key With No Door', measure: ({ secrets }) => secrets, target: 1, needs: 'story-drybell-camp',
    text: 'Somebody handed in a key and no address. Read what the islands leave lying about, and reach 1 hidden place.',
    reward: { draw: 2, shell: 2, pearl: 1, dust: 35, shard: 10 },
  },
  {
    id: 'side-isolde-note', topic: 'collect', title: 'One Good Note', measure: ({ topSignature }) => topSignature, target: 2, needs: 'story-drybell-warden',
    text: 'Isolde says a bell has one note, so it had better be a good one. Raise a signature skill to rank 2.',
    reward: { shell: 2, dust: 84, shard: 15 },
  },
  {
    id: 'side-moth-tower', topic: 'tower', title: 'Room on the Wall', measure: ({ towerBest }) => towerBest, target: 5, needs: 'story-drybell-warden',
    text: 'Moth keeps the scores at the Tower gate, and has left a gap where your name could go. Beat floor 5.',
    reward: { draw: 2, shell: 2, pearl: 1, dust: 42, shard: 10 },
  },
  {
    id: 'side-perrin-keepsake', topic: 'explore', title: 'Something to Hold', measure: 'keepsakesFound', target: 2, needs: 'story-drybell-warden',
    text: 'Perrin says a driftkin that wants to change likes to hold on to something. Find 2 keepsakes. Wardens part with them, and so do places nobody marked.',
    reward: { draw: 2, shell: 3, dust: 60, shard: 12 },
  },
  {
    id: 'side-juno-evolve', topic: 'collect', title: 'Drawn in Ink', measure: 'evolved', target: 1, needs: 'story-lanternmire-camp',
    text: 'Juno has put one of your driftkin on the chart, in ink, and says it had better not change. Evolve 1 driftkin.',
    reward: { shell: 2, dust: 91, shard: 8 },
  },
  {
    id: 'side-nettie-lamps', topic: 'collect', title: 'Company for the Lamps', target: 3, needs: 'story-lanternmire-warden',
    measure: ({ kin }) => kin.filter(({ elements }) => elements.includes('lumen')).length,
    text: 'Nettie slept nine hours and woke up worried that the lamps were lonely. Befriend 3 kinds of Lumen driftkin to sit with them.',
    reward: { draw: 3, shell: 4, pearl: 1, dust: 18 },
  },
  {
    id: 'side-tobin-glass', topic: 'collect', title: 'Back in the Fire', measure: ({ topStar }) => topStar, target: 3, needs: 'story-kiln-warden',
    text: 'Tobin says good glass goes back in the fire more than once, and so does he. Bring one driftkin to 3 stars.',
    reward: { dust: 42, shard: 45 },
  },
  {
    id: 'side-orla-reading', topic: 'combat', title: 'Within Tolerance', measure: ({ topLevel }) => topLevel, target: 40, needs: 'story-vane-warden',
    text: 'Orla has measured your team twice, to be fair to it. Raise one driftkin to level 40 and she will call it "acceptable".',
    reward: { draw: 2, shell: 3, dust: 53, shard: 15 },
  },
  {
    id: 'side-halden-names', topic: 'collect', title: 'Tell Me Their Names', measure: ({ kin }) => kin.length, target: 40, needs: 'story-stillwater-warden',
    text: 'Halden watched one wave for forty years and missed everything else. Befriend 40 kinds of driftkin, and tell him about them.',
    reward: { draw: 5, shell: 4, pearl: 3, dust: 14 },
  },
];

export const SIDE: Goal[] = REQUESTS.map((request) => ({ ...request, kind: 'side' }));
