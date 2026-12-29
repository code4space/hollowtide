import type { PlaceId, StoryLine } from '@hollowtide/contracts';
import { say, tell } from '../cast.js';

// Arrival is told on the first visit, a find once a day at most
export interface HollowTale { arrival: StoryLine[]; finds: string[] }
// In this order the finds tell a story
export const HOLLOW_TALES: Record<PlaceId, HollowTale> = {
  glade: {
    arrival: [
      tell('Reeds higher than your head, and in the middle of them a hollow tree. The spiral on it was cut before the tree was hollow.'),
      say('perrin', 'Everybody passes through here once. It is the ones who come back that I worry about.'),
      tell('You put your ear to the bark. Something in there has its ear to the other side.'),
    ],
    finds: [
      'Inside the tree, at the height of a child, is a little shelf, and whoever was here last has left something on it for whoever comes next.',
      'There is a left boot in the mud, and the snail that lives in it has put up a door.',
      'A ring has been pressed into the dry grass, as wide as a cart and still warm, with crumbs in the middle.',
      'A cup hangs on a branch, with a request to rinse it, since the last person did not.',
      'The reeds have been plaited together over the path, very neatly, as far up as a small paw can reach.',
      'If you follow the spiral inwards with one finger, it takes a good deal longer than following it out.',
      'The path goes over a small round hill, and the path is older than the hill.',
      'A line of wet pebbles leads from the pond to the tree, as if the water had wanted to hear it too.',
      'Between the roots lies a nest of seven spoons, all of them polished, and no two from the same house.',
      'Low down on the trunk there is a second spiral, and that one was not made with a knife but with a claw.',
      'When the wind drops, the reeds stop, and the tree goes on for one breath longer.',
      'The marks of eleven children are pencilled on the inside of the bark, to show how much they had grown, and one of them is Juno.',
      'In one place the bark had nearly closed over the spiral, and it has been cut free again, not very long ago.',
      'At noon the sun falls straight down through the tree, and for a minute you see that the spiral does not end at the roots.',
    ],
  },
  stair: {
    arrival: [
      tell('Behind the last lamp on Lanternmire a stair goes down, black stone, round and round, into water as clear as air. There are lamps on it too, all the way to where you cannot see any more.'),
      say('nettie', 'Those are not mine, love. I have never filled one of them. I have never seen one go out, either.'),
      tell('You count the steps on the way down. On the way up there is one more.'),
    ],
    finds: [
      'The steps are worn hollow in the middle, and the further down you go, the deeper it gets.',
      'There is a rail at your knee, a rail at your shoulder, and one far above your head, and all three have been rubbed bright by use.',
      'The lamps burn under water, every one of them turned down low.',
      'On the first landing stands a bench with a hook beside it, much too high for any coat that you ever saw.',
      'The hinges of the old door have been wrapped in wool, layer upon layer, by many different hands.',
      'A word is cut into every step, too worn to read, but if you go down slowly your feet can tell that it rhymes.',
      'The soot is only ever on the upper side of the lamps, so they were always lit by a person who was on the way back up.',
      'Bare feet have left their print in the stone, over and over, and it is only the toes.',
      'On one of the long shelves lies a folded blanket, and you walk eleven paces from one end of the hem to the other.',
      'Four words in a row can still be read, one to a step: all boats are in.',
      'On a ledge there is the ring that a cup has left, and next to it the ring of another cup, in which you could take a bath.',
      'If you hum down here, the water hums it back to you, a little lower, and with the mistake put right.',
      'There is a scratch on the wall for every night, thousands of them, all the way down, and the last one is only half as long.',
      'Far down, one step has been worn into a seat, and the wall next to it is smooth where a head leaned.',
      'The lowest step that you can reach has no word on it, only a hand, laid flat, as one feels whether a child is asleep.',
      'Deep under the black water there is one more lamp, and that one has been left on.',
    ],
  },
  orrery: {
    arrival: [
      tell('The path goes up through the clouds and comes out on a cliff, in front of a dome with a crack in it. Inside, great brass rings are turning, very slowly, and nothing turns them.'),
      say('juno', 'I have drawn this cliff twice. Both times I left a gap just here, and I did not know why.'),
      tell('A star comes in through the crack, bounces, and rolls under the lowest ring. You wait for the bang. There is only a small sound, like a ball in the next room.'),
    ],
    finds: [
      'One of the fallen stars has gone cold behind the lowest ring, and it lies in the hand as if it had been made for that.',
      'There is a ring for the sun, a ring for the moon, one for each of the wanderers, and one with nothing on it at all, which has been oiled the most.',
      'All the stone seats face the same piece of sky, and there is no star in it.',
      'Dark blue hairs are caught in every hinge, each as long as your arm, and after sunset they shine.',
      'In the middle of the floor the stone is worn down where a person used to stand, always with the left foot forward.',
      'Next to the worn place there is another, lower and rounder, where something used to sit.',
      'Chalk lines run along the wall, one above the other, and every one of them is a curve that goes up and does not come down.',
      'The bowl under the stairs is as big as a bath, and there was a name on it once, before it was licked away.',
      'There are tooth marks on the smallest ring, quite gentle ones, as if it had been fetched.',
      'By the door hangs a lead as long as a street, and it has never been used.',
      'The oldest star map in the dome has seven stars on it, and all the others have been put in since, one at a time, by the same hand.',
      'The three spirals have been drawn on one sheet here, the tree, the stair and the floor of the dome, and only the last turn does not fit.',
      'The pieces of the dome are lying on the grass outside, so whatever made that crack was not coming in.',
      'Two words are scratched into the doorpost, low down, at the height of a nose: back soon.',
      'Since you were last here the empty ring has moved by the width of a finger, towards the door.',
    ],
  },
};
