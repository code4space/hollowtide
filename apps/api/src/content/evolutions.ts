import type { Element, Keepsake, Taste } from '@hollowtide/contracts';
import type { FindId } from './finds.js';
import type { MemoryKey } from './memories.js';
import { getSpecies, speciesNamed, type Species } from './species.js';

// Hint is all a player reads until the need is known
export type EvolutionNeed = { target: number; hint: string } & (
  | { kind: 'level' | 'dust' | 'secrets' | 'tower' | 'star' | 'rank' | 'bond' }
  | { kind: 'fed'; taste: Taste }
  | { kind: 'find'; find: FindId }
  | { kind: 'keepsake'; keepsake: Keepsake }
  | { kind: 'memory'; memory: MemoryKey }
  | { kind: 'kinds'; element: Element }
  | { kind: 'friend'; family: string }
  | { kind: 'island'; island: string }
);
export interface EvolutionPath { from: Species; to: Species; whisper: string; needs: EvolutionNeed[] }

const level = (target: number, hint: string): EvolutionNeed => ({ kind: 'level', target, hint });
const dust = (target: number, hint = 'Change is dusty work. Keep some by.'): EvolutionNeed => ({ kind: 'dust', target, hint });
const keepsake = (id: Keepsake, hint: string): EvolutionNeed => ({ kind: 'keepsake', keepsake: id, target: 1, hint });
const memory = (id: MemoryKey, target: number, hint: string): EvolutionNeed => ({ kind: 'memory', memory: id, target, hint });
const fed = (taste: Taste, target: number, hint: string): EvolutionNeed => ({ kind: 'fed', taste, target, hint });
const kinds = (element: Element, target: number, hint: string): EvolutionNeed => ({ kind: 'kinds', element, target, hint });

const path = (from: string, to: string, whisper: string, ...needs: EvolutionNeed[]): EvolutionPath => ({ from: speciesNamed(from), to: speciesNamed(to), whisper, needs });

export const EVOLUTIONS: EvolutionPath[] = [
  path('Brinepup', 'Brinehelm', 'The shell on its head has become a tight fit. It has started to look at bigger ones.',
    level(16, 'It has some growing to do before a helmet will sit straight.'), dust(50),
    memory('wins', 8, 'A squire is made by standing next to somebody. Stand together more often.')),
  path('Brinehelm', 'Maelshield', 'Half a shield covers half a friend. It has been doing the sums.',
    level(34, 'The whole shield is heavy. Its arms are not ready.'), dust(150)),
  path('Brinehelm', 'Buccanotter', 'Some oaths are broken on purpose. It keeps looking at the horizon, and then at the rope.',
    level(32, 'It is still too young to be this angry.'),
    keepsake('bell', 'It listens for a bell that no longer rings. A piece of one might settle the matter.'),
    memory('knockouts', 25, 'It has begun to finish fights instead of standing in front of them. Let it.')),

  path('Dewmote', 'Medusong', 'At night it hums towards any light, and waits for the light to hum back.',
    level(14, 'A drop this small cannot hold a long note.'), dust(40),
    kinds('lumen', 2, 'It sings better in bright company. Find it friends who glow.')),

  path('TBoy', 'Buoyant', 'Every morning he reads his own name aloud. Lately he stops halfway, as if he had lost his place.',
    level(24, 'He rides high in the water. A few more storms, and he will sit right.'),
    { kind: 'find', find: 'missingU', target: 1, hint: 'There is a pale patch in his paint, between two letters. Something used to be there.' }),

  path('Cinderkid', 'Slagbuck', 'It has headbutted the stove, the door and the ferry. The horns are winning.',
    level(18, 'The horns itch. They are not done yet.'), dust(60)),
  path('Slagbuck', 'Forgehorn', 'It lies down beside any furnace it can find, and rests its brow against the iron.',
    level(34, 'Good metal takes its time, and so does this one.'), dust(100),
    keepsake('glass', 'It wants something to set its horns around. Something that went through Tobin\'s fire and stayed clear.')),
  path('Slagbuck', 'Blazehart', 'It looked back at what it had burned, and its legs began to shake. They wanted to run.',
    level(32, 'It does not know yet how fast it is.'),
    keepsake('feather', 'It needs a thing that has only ever belonged to the wind.'),
    memory('reactions', 12, 'Fire is dull on its own. Let it find what others have left on a foe, and set it off.')),
  path('Kettlewren', 'Samovulture', 'It sings when it boils. Lately it has been trying to sing lower.',
    level(22, 'It still boils over at every little thing.'), dust(60),
    memory('heats', 3, 'It fights best when the air shimmers like the road to the kilns.')),
  path('Snuffox', 'Vixtinguish', 'The harbour lamps go out a little earlier every night. It has an alibi, and nobody has asked.',
    level(23, 'One snuffer is as much as it can carry. For now.'),
    kinds('ember', 4, 'It likes to sit close to friends who burn. It says that it is only looking.')),

  path('Thimbloom', 'Brambloom', 'The foxglove no longer fits, and it is too polite to say so.',
    level(17, 'Roots first. Flowers later.'), dust(50)),
  path('Brambloom', 'Hedgerow', 'Something has built a nest on its back. It has stopped turning over in its sleep.',
    level(34, 'A hedge is only a bramble that stayed. This one has not stayed long enough.'), dust(150)),
  path('Brambloom', 'Briarmour', 'Not every garden wants to be picked. Some close the gate, and stand in front of it.',
    level(30, 'Its thorns still bend.'),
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
  path('Gustray', 'Stormanta', 'When it banks, the hair on your arms stands up. The clouds have noticed too.',
    level(34, 'The big weather will not carry it yet.'), dust(150)),
  path('Kitelet', 'Auroray', 'Every other kite took the first good wind. This one let it pass, and went on waiting.',
    level(30, 'Waiting is most of it. Let it stay small a good while longer.'),
    keepsake('feather', 'It wants proof that the wind remembers it. Something a weather vane let go of.'),
    kinds('frost', 4, 'It watches the ones who walk the cold road. It would like to know more of them.')),
  path('Cumulamb', 'Nimbaram', 'The fleece is heavier every morning, and there has been no rain for days.',
    level(24, 'A small cloud makes a small shower.'), dust(60),
    memory('rains', 3, 'It is happiest when you win in the wet.')),
  path('Nyaminyut', 'Nyumbra', 'The drawstring is loose, and it is dark in there. It is darker than it should be.',
    level(24, 'Its eyes are still bigger than its stomach.'),
    fed('bitter', 6, 'It makes a face at anything bitter, and then it asks for more.')),
  path('Nyaminyut', 'Nyamelody', 'It hums while it chews. Yesterday the humming went on after the food was gone.',
    level(24, 'It knows one note, and is very proud of it. More will come.'),
    fed('sweet', 6, 'Something sweet makes it sing a little. Something sweet every day might make it sing a lot.'),
    keepsake('bell', 'It has left a small space in its middle, for something that once rang.')),
  path('Parasquall', 'Krakenopy', 'It turned inside out again this morning. This time it stayed like that for a while, and liked it.',
    level(23, 'It still blows away when nobody holds on.'),
    memory('storms', 3, 'It opens widest when it thunders. Win a few under it.')),

  path('Cairnlet', 'Cairnox', 'Somebody has put another stone on top. Nobody saw who. It is standing taller.',
    level(20, 'Stones are in no hurry. Neither should you be.'), dust(60)),
  path('Cairnox', 'Dolmenace', 'There is a draught coming from inside it, as if a door stood open somewhere.',
    level(36, 'It takes a very long time to become a place.'), dust(150)),
  path('Cairnox', 'Mosshenge', 'It lay down in the wet grass and did not get up. Things are growing on it. It looks pleased.',
    level(34, 'Moss likes old stone. This is not old stone yet.'),
    keepsake('wick', 'The moss leans towards a light that was never lit.'),
    memory('long', 8, 'It does not care for quick victories. Stay until the fight has grown old.')),
  path('Quarrat', 'Cragnaw', 'It has eaten the lunch tin, the toolbox and part of a quay.',
    level(15, 'The teeth are ahead of the rest of it.'),
    memory('guards', 6, 'It loves the sound a guard makes when it cracks, and would like to hear it again.')),

  path('Hopfuse', 'Jackafuse', 'It arrives before you call it. Soon it will arrive before you think of it.',
    level(18, 'The spark is there. The legs have to catch up.'), dust(60)),
  path('Jackafuse', 'Thunderjack', 'Before bad weather it sits on the highest roof, and will not come down.',
    level(34, 'Lightning would still knock it over.'), dust(100),
    memory('storms', 5, 'It wants to win with thunder overhead.')),
  path('Jackafuse', 'Shortfuse', 'There is a smell of burnt hair, and a grin. Something in it has decided not to wait its turn.',
    level(30, 'Its fuse is still too long.'),
    keepsake('glass', 'It likes things that went into the fire soft and came out sharp.'),
    memory('lastStanding', 3, 'It learns the most when everybody else is down and the fight is not over.')),
  path('Fizzard', 'Finalizard', 'It has been about to go off since spring. Today it looked at its tail, and made a plan.',
    level(18, 'The paper has not dried yet. Give it time.'),
    memory('long', 4, 'It likes a fight that takes its time. The best part comes at the end.')),
  path('Filabee', 'Regalamp', 'It has begun to bow to flowers, and to expect something back.',
    level(24, 'A small lamp. It flickers when it is nervous.'), dust(60),
    kinds('bloom', 4, 'A queen needs a garden. Bring it friends with roots.')),

  path('Erminkle', 'Erminence', 'It no longer runs on all fours when there are guests in the room.',
    level(18, 'Manners come with age. Some of them.'), dust(60)),
  path('Erminence', 'Rimeregent', 'Wherever it sits down, the others stand a little straighter.',
    level(34, 'Not everybody takes it seriously yet. It is keeping a list.'), dust(150)),
  path('Erminence', 'Stoatiletto', 'It still says please. It has stopped waiting for the answer.',
    level(32, 'There is still some warmth in it.'),
    keepsake('drop', 'It wants water that has forgotten how to fall, to make something very thin out of.'),
    { kind: 'rank', target: 3, hint: 'It rehearses its own best trick in the dark, over and over. Help it to get that right.' }),
  path('Yaklet', 'Shiveryak', 'The fringe has reached the ground. Somewhere in there, it has grown.',
    level(12, 'It is still mostly hair.'),
    memory('wins', 15, 'It grows broad in good company. Bring it along, even when it is slow.')),
  path('Floeling', 'Floemperor', 'Its piece of ice is no smaller than it was. It just looks that way, with that chin up.',
    level(23, 'It cannot see over its own collar yet.'),
    kinds('tide', 4, 'There is room on the ice, and nobody on it. Bring it friends who can swim.')),

  path('Nudibrat', 'Nudibrute', 'It was rude to somebody much bigger, and got away with it. It is drawing conclusions.',
    level(18, 'All colour, no weight.'), dust(60)),
  path('Nudibrute', 'Nudibaron', 'It has started to enter rooms slowly, so that everybody gets to see.',
    level(34, 'A cape like that has to be grown into.'), dust(150)),
  path('Nudibrute', 'Nudibastion', 'Somebody small is hiding behind it. It has decided not to move.',
    level(32, 'It still sways when the wind leans on it.'),
    keepsake('bell', 'A bell on Drybell used to tell people to get behind something. It would like a piece of that.'),
    memory('poisoned', 40, 'The more of them feel ill, the fewer of them come close. It has noticed.')),
  path('Tonicat', 'Apothecat', 'It has begun to write labels. Nobody can read them, and so far nobody has complained.',
    level(24, 'It still tests everything on itself. That passes with age.'), dust(60),
    memory('healed', 2500, 'A healer is made by patients. Let it patch up more of you.')),
  path('Threadle', 'Loominous', 'There is a corner of your bag that glows at night. It has moved in, and is building.',
    level(14, 'A loom weighs more than it does. That will change.'),
    { kind: 'bond', target: 2, hint: 'It hides when you look straight at it. Sit with it until it forgets to.' }),

  path('Mopewing', 'Dolemoth', 'The hood fits better now. For some reason that makes it sadder.',
    level(18, 'It has not seen enough to be properly sad.'), dust(60)),
  path('Dolemoth', 'Requimoth', 'At night it hums the names of boats. The list grows longer, and so do its wings.',
    level(34, 'It does not know the whole song yet.'), dust(150)),
  path('Dolemoth', 'Lullamoth', 'Somebody who could not sleep leaned against it, and nearly did. It has thought of little else.',
    level(30, 'Its wings are still too thin to be a blanket.'),
    keepsake('wick', 'It is looking for a wick that nobody ever needed to light.'),
    memory('slept', 10, 'It has found out that some foes only need a nap. Let it try that again.')),
  path('Lurelet', 'Anglurk', 'The lamp on its head has begun to look like several. It says it has company.',
    level(25, 'The jaw is coming along. The rest of it is behind.'), dust(60),
    { kind: 'secrets', target: 2, hint: 'It trusts people who find places that are on no chart.' }),

  path('Lampinch', 'Lampincer', 'The lantern rattles. There is less room in there than there was.',
    level(18, 'It is still small enough to sit on a windowsill.'), dust(60)),
  path('Lampincer', 'Pharoclaw', 'Every evening it climbs the harbour steps, to see a little further.',
    level(34, 'A light that size needs a back that can carry it.'), dust(100),
    { kind: 'tower', target: 15, hint: 'It wants to know how the islands look from high up. Moth could tell you where the stairs are.' }),
  path('Lampincer', 'Wreckluse', 'A light can bring a ship in. It can also bring a ship in wrong. It wonders what became of that ship.',
    level(34, 'Old timber would crush it now.'),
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
