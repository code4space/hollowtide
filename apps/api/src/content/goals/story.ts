import type { Goal, Measure } from '../goals.js';

type IslandId = 'drybell' | 'lanternmire' | 'kiln' | 'vane' | 'stillwater';
const camp = (island: IslandId): Measure => ({ camps }) => camps(island);
const places = (island: IslandId): Measure => ({ places }) => places(island);
const warden = (island: IslandId): Measure => ({ finished }) => Number(finished(island));

type Chapter = Omit<Goal, 'kind' | 'topic' | 'target' | 'needs'> & { target?: number };
const CHAPTERS: Chapter[] = [
  {
    id: 'story-drybell-camp', title: 'Eleven Dry Days', measure: camp('drybell'),
    text: 'The ferry stops short of Drybell Cay, because the sea does. Cross the sand and find a camp to rest in.',
    reward: { draw: 3, reed: 6, dust: 60, shard: 10 },
  },
  {
    id: 'story-drybell-road', title: 'Follow the Ringing', measure: places('drybell'), target: 6,
    text: 'A bell does not ring by itself for eleven days. Clear 6 places on Drybell Cay and find out who has the rope.',
    reward: { draw: 3, shell: 3, pearl: 1, dust: 70, shard: 15 },
  },
  {
    id: 'story-drybell-warden', title: 'Let It Be Quiet', measure: warden('drybell'), titleReward: 'kind-to-bells',
    text: 'Isolde Brack is ringing for a tide that cannot hear her. Beat Tollgrim, so she can put the rope down.',
    reward: { draw: 4, shell: 3, pearl: 2, dust: 80, shard: 20 },
  },
  {
    id: 'story-lanternmire-camp', title: 'Who Took the Lamps?', measure: camp('lanternmire'),
    text: 'The lamps are gone from Lanternmire, and Perrin now steers by bumping into things. Feel your way to a camp.',
    reward: { draw: 3, shell: 3, dust: 80, shard: 15 },
  },
  {
    id: 'story-lanternmire-warden', title: 'Nettie Cannot Sleep', measure: warden('lanternmire'), titleReward: 'lamp-carrier',
    text: 'Nettie Sallow thinks the tide is lost, and has hung up every lamp where it might see. Beat Murkmother, and take a turn at the watch.',
    reward: { draw: 4, shell: 3, pearl: 2, dust: 100, shard: 20 },
  },
  {
    id: 'story-kiln-camp', title: 'Mind the Glass', measure: camp('kiln'),
    text: 'Kiln Atoll is a ring of furnaces around a red lagoon. Reach a camp while your boots still have soles.',
    reward: { draw: 4, reed: 4, shell: 3, dust: 90, shard: 15 },
  },
  {
    id: 'story-kiln-warden', title: 'A Very Gentle Furnace', measure: warden('kiln'),
    text: 'Tobin Ashgrove means to melt the wall in the sea. He is kind, and careful, and wrong. Beat Slagmaw, then talk it over.',
    reward: { draw: 4, shell: 3, pearl: 2, dust: 120, shard: 30 },
  },
  {
    id: 'story-vane-camp', title: 'Hold On to Your Hat', measure: camp('vane'),
    text: 'At the Vane Stacks, a bridge is only a bridge while the wind agrees. Reach a camp between gusts.',
    reward: { draw: 4, reed: 4, shell: 3, dust: 100, shard: 20 },
  },
  {
    id: 'story-vane-warden', title: 'Correct to Four Places', measure: warden('vane'),
    text: 'Orla Quill has worked out exactly how long the wall will last. She has told nobody. Beat Vanegloria, and hear the number.',
    reward: { draw: 4, shell: 3, pearl: 3, dust: 140, shard: 30 },
  },
  {
    id: 'story-stillwater-camp', title: 'Where the Sea Stands Up', measure: camp('stillwater'),
    text: 'There is a wall of water with a light on in front of it. Reach a camp on the Standing Sea. Walk softly.',
    reward: { draw: 4, reed: 4, shell: 3, pearl: 1, dust: 120, shard: 25 },
  },
  {
    id: 'story-stillwater-road', title: 'Somebody for Tea', measure: places('stillwater'), target: 6,
    text: 'Halden Sable has sat with his machine for forty years, and the kettle is still on. Clear 6 places on the Standing Sea and go up.',
    reward: { draw: 4, shell: 3, pearl: 2, dust: 140, shard: 30 },
  },
  {
    id: 'story-stillwater-warden', title: 'Let It Down Slowly', measure: warden('stillwater'), titleReward: 'held-the-rope',
    text: 'One wave, held up for forty years. It cannot stay, and it must not fall. Beat Thalassar, and put every hand on the rope.',
    reward: { draw: 5, shell: 3, pearl: 4, dust: 160, shard: 36 },
  },
];

export const STORY: Goal[] = CHAPTERS.map((chapter, i) => ({ target: 1, ...chapter, kind: 'story', topic: 'explore', needs: CHAPTERS[i - 1]?.id }));
