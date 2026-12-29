import type { Element, Keepsake, Taste } from '@hollowtide/contracts';
import type { FindId } from './finds.js';
import type { MemoryKey } from './memories.js';
import { getSpecies, speciesNamed, type Species } from './species.js';

// Hint is all a player reads until the need is known
export type EvolutionNeed = { target: number; hint: string } & (
  | { kind: 'level' | 'dust' | 'secrets' | 'tower' | 'star' | 'rank' | 'bond' | 'amber' | 'echoes' }
  // Into is the form that waits in the water
  | { kind: 'trial'; into: number }
  | { kind: 'fed'; taste: Taste }
  | { kind: 'find'; find: FindId }
  | { kind: 'keepsake'; keepsake: Keepsake }
  | { kind: 'memory'; memory: MemoryKey }
  | { kind: 'kinds'; element: Element }
  | { kind: 'friend'; family: string }
  | { kind: 'island'; island: string }
);
// Great ones lead to tier 6 and up
export interface EvolutionPath { from: Species; to: Species; whisper: string; needs: EvolutionNeed[]; great: boolean }

const level = (target: number, hint: string): EvolutionNeed => ({ kind: 'level', target, hint });
const dust = (target: number, hint = 'Change is dusty work. Keep some by.'): EvolutionNeed => ({ kind: 'dust', target, hint });
const keepsake = (id: Keepsake, hint: string): EvolutionNeed => ({ kind: 'keepsake', keepsake: id, target: 1, hint });
const memory = (id: MemoryKey, target: number, hint: string): EvolutionNeed => ({ kind: 'memory', memory: id, target, hint });
const fed = (taste: Taste, target: number, hint: string): EvolutionNeed => ({ kind: 'fed', taste, target, hint });
const kinds = (element: Element, target: number, hint: string): EvolutionNeed => ({ kind: 'kinds', element, target, hint });

const path = (from: string, to: string, whisper: string, ...needs: EvolutionNeed[]): EvolutionPath => ({ from: speciesNamed(from), to: speciesNamed(to), whisper, needs, great: false });

type GreatTier = 6 | 7;
export const GREAT: Record<GreatTier, { level: number; bond: 2 | 3; amber: number; echoes: number }> = {
  6: { level: 36, bond: 2, amber: 1, echoes: 3 },
  7: { level: 42, bond: 3, amber: 3, echoes: 6 },
};
const BOND_HINTS = {
  2: 'It will not do this in front of a stranger. Spend some time together.',
  3: 'It wants somebody there who would know it in the dark. That takes a while.',
};
// Its own story, and what every great change asks for
function great(from: string, to: string, whisper: string, levelHint: string, ...own: EvolutionNeed[]): EvolutionPath {
  const into = speciesNamed(to);
  const asked = GREAT[into.tier as GreatTier];
  const shared: EvolutionNeed[] = [
    { kind: 'bond', target: asked.bond, hint: BOND_HINTS[asked.bond] },
    { kind: 'trial', into: into.id, target: 1, hint: 'It walks around still water lately. Sooner or later it will have to look in.' },
    { kind: 'amber', target: asked.amber, hint: 'Something has to wake it, and it lies deep. It glows a little, and it is warm in the hand.' },
    { kind: 'echoes', target: asked.echoes, hint: 'It listens for the rest of its family. A few more of those voices would help.' },
  ];
  return { ...path(from, to, whisper, level(asked.level, levelHint), ...own, ...shared), great: true };
}

export const EVOLUTIONS: EvolutionPath[] = [
  path('Brinepup', 'Brinehelm', 'The shell on its head has become a tight fit. It has started to look at bigger ones.',
    level(16, 'It has some growing to do before a helmet will sit straight.'), dust(50),
    memory('wins', 8, 'A squire is made by standing next to somebody. Stand together more often.')),
  great('Brinehelm', 'Maelshield', 'Half a shield covers half a friend. It has been doing the sums.',
    'The whole shield is heavy. Its arms are not ready.'),
  great('Brinehelm', 'Buccanotter', 'Some oaths are broken on purpose. It keeps looking at the horizon, and then at the rope.',
    'It is still too young to be this angry.',
    keepsake('bell', 'It listens for a bell that no longer rings. A piece of one might settle the matter.'),
    memory('knockouts', 25, 'It has begun to finish fights instead of standing in front of them. Let it.')),

  path('Waddlet', 'Mallardroit', 'It fell in the harbour twice today. The second time it bowed.',
    level(14, 'The boots are still too big. Both of them, and differently.'), dust(40),
    memory('struck', 25, 'It gets knocked over, and gets up, and tidies itself. It seems to learn something every time.')),

  path('Dewmote', 'Medusong', 'At night it hums towards any light, and waits for the light to hum back.',
    level(14, 'A drop this small cannot hold a long note.'), dust(40),
    kinds('lumen', 2, 'It sings better in bright company. Find it friends who glow.')),

  path('TBoy', 'Buoyant', 'Every morning he reads his own name aloud. Lately he stops halfway, as if he had lost his place.',
    level(24, 'He rides high in the water. A few more storms, and he will sit right.'),
    { kind: 'find', find: 'missingU', target: 1, hint: 'There is a pale patch in his paint, between two letters. Something used to be there.' }),

  path('Cinderkid', 'Slagbuck', 'It has headbutted the stove, the door and the ferry. The horns are winning.',
    level(18, 'The horns itch. They are not done yet.'), dust(60)),
  great('Slagbuck', 'Forgehorn', 'It lies down beside any furnace it can find, and rests its brow against the iron.',
    'Good metal takes its time, and so does this one.',
    keepsake('glass', 'It wants something to set its horns around. Something that went through Tobin\'s fire and stayed clear.')),
  great('Slagbuck', 'Blazehart', 'It looked back at what it had burned, and its legs began to shake. They wanted to run.',
    'It does not know yet how fast it is.',
    keepsake('feather', 'It needs a thing that has only ever belonged to the wind.'),
    memory('reactions', 12, 'Fire is dull on its own. Let it find what others have left on a foe, and set it off.')),
  path('Kettlewren', 'Samovulture', 'It sings when it boils. Lately it has been trying to sing lower.',
    level(22, 'It still boils over at every little thing.'), dust(60),
    memory('heats', 3, 'It fights best when the air shimmers like the road to the kilns.')),
  path('Snuffox', 'Vixtinguish', 'The harbour lamps go out a little earlier every night. It has an alibi, and nobody has asked.',
    level(23, 'One snuffer is as much as it can carry. For now.'),
    kinds('ember', 4, 'It likes to sit close to friends who burn. It says that it is only looking.')),

  great('Crumbino', 'Rotinoo', 'It has begun to smell of morning. Three gulls and a baker have followed it home.',
    'It is still soft in the middle. That is nice, but it is not a rhino yet.',
    memory('heats', 5, 'Nothing rises in the cold. It wants to stand where the air shimmers, and win there.'),
    fed('salty', 4, 'A pinch of salt, it says. Every good loaf begins with an argument about salt.')),

  path('Thimbloom', 'Brambloom', 'The foxglove no longer fits, and it is too polite to say so.',
    level(17, 'Roots first. Flowers later.'), dust(50)),
  great('Brambloom', 'Hedgerow', 'Something has built a nest on its back. It has stopped turning over in its sleep.',
    'A hedge is only a bramble that stayed. This one has not stayed long enough.'),
  great('Brambloom', 'Briarmour', 'Not every garden wants to be picked. Some close the gate, and stand in front of it.',
    'Its thorns still bend.',
    keepsake('wick', 'It keeps watch at night with nothing to see by. A piece of a lamp would help, if the lamp was never lit.'),
    memory('struck', 120, 'Every blow leaves it a little harder. It has stopped stepping aside.')),
  path('Sporrow', 'Toadstork', 'It coughed on a gull last week. The gull had to sit down. It has been thinking about this.',
    level(15, 'The hat is bigger than the bird. For now.'),
    memory('poisoned', 20, 'It would like to see more of them turn a little green.')),
  path('Trumpetal', 'Elephanfare', 'It has started to play a second part. There is only one of it, and still you hear two.',
    level(22, 'Big music needs big lungs. It is working on the lungs.'),
    memory('wins', 15, 'It plays after every victory, and is running out of tunes. Give it cause for more.')),

  path('Kitelet', 'Gustray', 'The ribbon has come loose from whatever used to hold it.',
    level(16, 'It still needs a running start.'), dust(50)),
  great('Gustray', 'Stormanta', 'When it banks, the hair on your arms stands up. The clouds have noticed too.',
    'The big weather will not carry it yet.'),
  great('Kitelet', 'Auroray', 'Every other kite took the first good wind. This one let it pass, and went on waiting.',
    'Waiting is most of it. Let it stay small a good while longer.',
    keepsake('feather', 'It wants proof that the wind remembers it. Something a weather vane let go of.'),
    kinds('frost', 4, 'It watches the ones who walk the cold road. It would like to know more of them.')),
  path('Cumulamb', 'Nimbaram', 'The fleece is heavier every morning, and there has been no rain for days.',
    level(24, 'A small cloud makes a small shower.'), dust(60),
    memory('rains', 3, 'It is happiest when you win in the wet.')),
  great('Nyaminyut', 'Nyumbra', 'The drawstring is loose, and it is dark in there. It is darker than it should be.',
    'Its eyes are still bigger than its stomach.',
    fed('bitter', 6, 'It makes a face at anything bitter, and then it asks for more.'),
    memory('dusks', 3, 'The evening comes, and it opens a little, and there is one lamp less. It would like more evenings.')),
  path('Nyaminyut', 'Nyamelody', 'It hums while it chews. Yesterday the humming went on after the food was gone.',
    level(24, 'It knows one note, and is very proud of it. More will come.'),
    fed('sweet', 6, 'Something sweet makes it sing a little. Something sweet every day might make it sing a lot.'),
    keepsake('bell', 'It has left a small space in its middle, for something that once rang.')),
  path('Parasquall', 'Krakenopy', 'It turned inside out again this morning. This time it stayed like that for a while, and liked it.',
    level(23, 'It still blows away when nobody holds on.'),
    memory('storms', 3, 'It opens widest when it thunders. Win a few under it.')),

  path('Cairnlet', 'Cairnox', 'Somebody has put another stone on top. Nobody saw who. It is standing taller.',
    level(20, 'Stones are in no hurry. Neither should you be.'), dust(60)),
  great('Cairnox', 'Dolmenace', 'There is a draught coming from inside it, as if a door stood open somewhere.',
    'It takes a very long time to become a place.'),
  great('Cairnox', 'Mosshenge', 'It lay down in the wet grass and did not get up. Things are growing on it. It looks pleased.',
    'Moss likes old stone. This is not old stone yet.',
    keepsake('wick', 'The moss leans towards a light that was never lit.'),
    memory('long', 8, 'It does not care for quick victories. Stay until the fight has grown old.')),
  path('Quarrat', 'Cragnaw', 'It has eaten the lunch tin, the toolbox and part of a quay.',
    level(15, 'The teeth are ahead of the rest of it.'),
    memory('guards', 6, 'It loves the sound a guard makes when it cracks, and would like to hear it again.')),

  path('Hopfuse', 'Jackafuse', 'It arrives before you call it. Soon it will arrive before you think of it.',
    level(18, 'The spark is there. The legs have to catch up.'), dust(60)),
  great('Jackafuse', 'Thunderjack', 'Before bad weather it sits on the highest roof, and will not come down.',
    'Lightning would still knock it over.',
    memory('storms', 5, 'It wants to win with thunder overhead.')),
  great('Jackafuse', 'Shortfuse', 'There is a smell of burnt hair, and a grin. Something in it has decided not to wait its turn.',
    'Its fuse is still too long.',
    keepsake('glass', 'It likes things that went into the fire soft and came out sharp.'),
    memory('lastStanding', 3, 'It learns the most when everybody else is down and the fight is not over.')),
  path('Fizzard', 'Finalizard', 'It has been about to go off since spring. Today it looked at its tail, and made a plan.',
    level(18, 'The paper has not dried yet. Give it time.'),
    memory('long', 4, 'It likes a fight that takes its time. The best part comes at the end.')),
  path('Jouley', 'Wombattery', 'The hair on your arms stands up when it hugs you. The pouch is full, and it is still saving.',
    level(20, 'It is round. It would like to have corners, and that takes time.'), dust(60),
    kinds('stone', 3, 'It looks up to those who sit where they were put. Bring it friends made of heavier things.')),
  great('Stingalong', 'Scorpylon', 'It hummed all night, and in the morning somebody far away hummed back.',
    'A line is only as good as its poles, and these are still short.',
    memory('storms', 5, 'It holds its tail up when it thunders. Win a few like that, and somebody might call.'),
    kinds('spark', 4, 'One pole is not a line. It would like to know more of those who crackle.')),
  path('Filabee', 'Regalamp', 'It has begun to bow to flowers, and to expect something back.',
    level(24, 'A small lamp. It flickers when it is nervous.'), dust(60),
    kinds('bloom', 4, 'A queen needs a garden. Bring it friends with roots.')),

  path('Erminkle', 'Erminence', 'It no longer runs on all fours when there are guests in the room.',
    level(18, 'Manners come with age. Some of them.'), dust(60)),
  great('Erminence', 'Rimeregent', 'Wherever it sits down, the others stand a little straighter.',
    'Not everybody takes it seriously yet. It is keeping a list.'),
  great('Erminence', 'Stoatiletto', 'It still says please. It has stopped waiting for the answer.',
    'There is still some warmth in it.',
    keepsake('drop', 'It wants water that has forgotten how to fall, to make something very thin out of.'),
    { kind: 'rank', target: 3, hint: 'It rehearses its own best trick in the dark, over and over. Help it to get that right.' }),
  path('Yaklet', 'Shiveryak', 'The fringe has reached the ground. Somewhere in there, it has grown.',
    level(12, 'It is still mostly hair.'),
    memory('wins', 15, 'It grows broad in good company. Bring it along, even when it is slow.')),
  path('Floeling', 'Floemperor', 'Its piece of ice is no smaller than it was. It just looks that way, with that chin up.',
    level(23, 'It cannot see over its own collar yet.'),
    kinds('tide', 4, 'There is room on the ice, and nobody on it. Bring it friends who can swim.')),

  path('Chinchillow', 'Eiderdowager', 'It has started to tell the others when to go to bed. They have started to listen.',
    level(26, 'Half of it is still a cushion. Nobody takes orders from a cushion.'), dust(60),
    { kind: 'friend', family: 'Threadle', target: 1, hint: 'It has all the down it needs. What it has not got is a friend who can sew.' }),
  great('Aspicle', 'Cobrrra', 'The scarf goes round once less than it used to. It says that it is n-not cold.',
    'It is thin yet, and it rattles in a draught.',
    kinds('frost', 4, 'It would feel better about shivering if it were not the only one.'),
    fed('spicy', 6, 'It does not need warming up, it says, and looks at the hot food, and says it again.')),

  path('Nudibrat', 'Nudibrute', 'It was rude to somebody much bigger, and got away with it. It is drawing conclusions.',
    level(18, 'All colour, no weight.'), dust(60)),
  great('Nudibrute', 'Nudibaron', 'It has started to enter rooms slowly, so that everybody gets to see.',
    'A cape like that has to be grown into.'),
  great('Nudibrute', 'Nudibastion', 'Somebody small is hiding behind it. It has decided not to move.',
    'It still sways when the wind leans on it.',
    keepsake('bell', 'A bell on Drybell used to tell people to get behind something. It would like a piece of that.'),
    memory('poisoned', 40, 'The more of them feel ill, the fewer of them come close. It has noticed.')),
  great('Chimlet', 'Fumigator', 'The pot on its back has a crack in it. Behind the crack there is a second pot, and a third.',
    'One chimney draws well. A row of them needs a longer back.',
    memory('poisoned', 30, 'It likes a room better when the others are coughing. Politely, it says.'),
    { kind: 'island', island: 'kiln', target: 1, hint: 'Somebody told it of a place where every roof smokes. It has not stopped asking since.' }),
  path('Tonicat', 'Apothecat', 'It has begun to write labels. Nobody can read them, and so far nobody has complained.',
    level(24, 'It still tests everything on itself. That passes with age.'), dust(60),
    memory('healed', 2500, 'A healer is made by patients. Let it patch up more of you.')),
  path('Threadle', 'Loominous', 'There is a corner of your bag that glows at night. It has moved in, and is building.',
    level(14, 'A loom weighs more than it does. That will change.'),
    { kind: 'bond', target: 2, hint: 'It hides when you look straight at it. Sit with it until it forgets to.' }),

  path('Mopewing', 'Dolemoth', 'The hood fits better now. For some reason that makes it sadder.',
    level(18, 'It has not seen enough to be properly sad.'), dust(60)),
  great('Dolemoth', 'Requimoth', 'At night it hums the names of boats. The list grows longer, and so do its wings.',
    'It does not know the whole song yet.'),
  great('Dolemoth', 'Lullamoth', 'Somebody who could not sleep leaned against it, and nearly did. It has thought of little else.',
    'Its wings are still too thin to be a blanket.',
    keepsake('wick', 'It is looking for a wick that nobody ever needed to light.'),
    memory('slept', 10, 'It has found out that some foes only need a nap. Let it try that again.')),
  path('Lurelet', 'Anglurk', 'The lamp on its head has begun to look like several. It says it has company.',
    level(25, 'The jaw is coming along. The rest of it is behind.'), dust(60),
    { kind: 'secrets', target: 2, hint: 'It trusts people who find places that are on no chart.' }),

  great('Monocalf', 'Telescopard', 'It has counted the stars, and got one too many. Now it is looking for the one that moved.',
    'The neck folds out a little further each month. It is not there yet.',
    { kind: 'secrets', target: 3, hint: 'It has noticed corners on the chart that nobody has drawn. It would like to be shown.' },
    { kind: 'island', island: 'vane', target: 1, hint: 'There is a chair up there, where the wind turns. It wants to see what one sees from it.' }),
  path('Lampinch', 'Lampincer', 'The lantern rattles. There is less room in there than there was.',
    level(18, 'It is still small enough to sit on a windowsill.'), dust(60)),
  great('Lampincer', 'Pharoclaw', 'Every evening it climbs the harbour steps, to see a little further.',
    'A light that size needs a back that can carry it.',
    { kind: 'tower', target: 15, hint: 'It wants to know how the islands look from high up. Moth could tell you where the stairs are.' }),
  great('Lampincer', 'Wreckluse', 'A light can bring a ship in. It can also bring a ship in wrong. It wonders what became of that ship.',
    'Old timber would crush it now.',
    keepsake('drop', 'It is looking for water that has stood still for longer than you have been alive.'),
    { kind: 'island', island: 'stillwater', target: 1, hint: 'The chart ends at a wall of water. So does what it wants to know.' }),
  path('Prismite', 'Prismantis', 'It counts its punches out loud, and is running out of numbers.',
    level(14, 'Fists first. The rest of it will follow.'),
    memory('knockouts', 20, 'It wants to be there for the last hit, and for that hit to be its own.')),
];

const byStart = Map.groupBy(EVOLUTIONS, ({ from }) => from.id);
export const pathsOf = (speciesId: number): EvolutionPath[] => byStart.get(speciesId) ?? [];
export const pathInto = (speciesId: number) => EVOLUTIONS.find(({ to }) => to.id === speciesId);
export const canGrow = (speciesId: number) => getSpecies(speciesId).evolvesTo.length > 0;
