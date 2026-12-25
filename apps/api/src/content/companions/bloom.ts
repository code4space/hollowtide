import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const BLOOM: Record<string, Companion> = {
  thimbloom: {
    nature: 'shy', food: 'nut', gift: 'ribbon', loves: 'pet', dislikes: 'play', home: 'lanternmire',
    acts: {
      pet: 'One place on it is soft. It turns that side towards you, and looks very hard at something else.',
      feed: 'It eats half, wraps the other half in a leaf, and puts that in your pocket for later.',
      play: 'It plays at a walk. It wins, because everybody else has fallen over something.',
      talk: 'It listens with its back to you. You have learned that this is the side that listens.',
      rest: 'It sits down near you. Then a little nearer. Neither of you has noticed anything.',
      gift: 'It smooths out the wrapping and saves it. It will look at the present later, when it is alone.',
      practise: 'It knocks the target over, is sorry, stands it up again, and mends the hole.',
    },
    refuses: 'It has found a loose thread somewhere, and is suddenly very busy with it. Another day, perhaps.',
    talk: [
      'You talk to a bush for some time. Later you find out that it was just a bush.',
      'You talk to a bush for some time. This time it is the right one.',
      'It showed you the back of its mending today. Nobody is ever shown the knots.',
      'It crossed the whole room to get to you, with everybody looking, and forgot to mind.',
    ],
    emote: { name: 'Last Drop', text: 'Holds out a single drop of dew, and does not spill it.' },
    idle: { name: 'Loose Ends', text: 'Finds a bit of string, ties a small neat knot in it, and puts it away.' },
    greeting: { name: 'Out From Behind', text: 'Looks round the edge of something, sees that it is you, and comes all the way out.' },
    accessory: { name: 'Odd Sock Scarf', text: 'It used to be a sock, and the heel has been darned in the wrong colour.' },
    skin: { name: 'Nettie\'s Pincushion', text: 'Cream and cornflower blue, with a round red bead on the tip of every spine.' },
    voice: { name: 'Indoor Voice', text: 'So soft that people stop talking in order to hear it.' },
    errand: {
      title: 'Behind the Left Ear', need: { care: 'pet', target: 4 },
      text: 'It is asking you something, while looking at the ceiling. Pet it 4 times, in the right place, and do not say anything about it.',
      done: 'The fourth time, it forgets to look at the ceiling. It shuts its eyes, and all its flowers turn round to face you. You do not say anything about it.',
    },
    scenes: [
      {
        title: 'The Wrong Green', lines: [
          tell('There was a hole in your sleeve last night. This morning there is a patch. It is green. The coat is not green.'),
          tell('You say, to nobody in particular, that a bit of green is what this coat always needed.'),
          say('nettie', 'It did that to my good tablecloth, love. I have never used the other one since.'),
          tell('Something behind the door breathes out. By evening there is a patch on the other sleeve as well. There was no hole there.'),
        ],
      },
      {
        title: 'The Empty Shell', lines: [
          tell('It has been saving something up all week, and you are not to look.'),
          tell('Now it is bringing it to you across the yard, one slow step at a time. It is a nut shell, full to the very edge with dew.'),
          tell('Halfway there, a gull shouts. It jumps, and all of it is gone.'),
          tell('It does not hide. It stands there for a moment, and then it comes the rest of the way, and gives you the empty shell.'),
        ],
      },
    ],
    page: {
      hint: 'The corner of this page was torn off once. It has been sewn back on, with grass.',
      text: 'It cannot bear to see a thing thrown out. I used to think that this was about jars. Then I had a bad winter, and was no use to anybody, and every morning there was something beside my bed: darned, or rinsed, or kept from the night before. It had taken a look at me, and thought just what it thinks about a jar. There is plenty of good left in that.',
    },
  },
  sporrow: {
    nature: 'mischievous', food: 'root', gift: 'marble', loves: 'talk', dislikes: 'pet', home: 'lanternmire',
    acts: {
      pet: 'It lets you. It wants you to understand that this is a favour, and that it writes those down.',
      feed: 'It makes it clear that the food is terrible and the helping is an insult. The plate is empty.',
      play: 'It changes the rules twice. You seem to owe it a button, and cannot say since when.',
      talk: 'It lets you have your say. Then it has the last word, and the one after that, to be safe.',
      rest: 'It keeps watch while you nap. When you wake up your laces are tied, but to each other.',
      gift: 'It holds the present up to the light, names a price, and is offended to hear that it was free.',
      practise: 'One shake, one cloud, and the target has a cough. You did not know that a target could.',
    },
    refuses: 'It steps out of reach. Somebody this important is not patted. You may write to it.',
    talk: [
      'It called you something. You asked a fisherman what it meant, and he went red.',
      'It used your name today. It was in the middle of an insult, but it was your name.',
      'Somebody at the market said a word against you. They will be in bed until Friday.',
      'It had the last word all ready. Then it looked at you, and let you have it.',
    ],
    emote: { name: 'No Apology', text: 'Shakes its hat once, disappears in the dust, and comes out looking pleased.' },
    idle: { name: 'Words With the Hat', text: 'Turns left, turns right, and argues with its own hat about it.' },
    greeting: { name: 'Announced to All', text: 'Tells everyone in the room that you are here, and what is wrong with you.' },
    accessory: { name: 'Brass Monocle', text: 'It sees perfectly well without it, but nobody else has one.' },
    skin: { name: 'Night Market', text: 'Ink blue and violet, with spots on the cap that glow gold like little stalls.' },
    voice: { name: 'Enormous Voice', text: 'The one it has always believed it had.' },
    errand: {
      title: 'Feared on Five Islands', need: { memory: 'poisoned', target: 12 },
      text: 'It told the whole orchard that it is feared on five islands, and now they are coming to check. Poison 12 foes before they get here.',
      done: 'They come, and they look it up and down. You tell them that you have not had one quiet night since you met it. It is the kindest thing that anybody has ever said about it.',
    },
    scenes: [
      {
        title: 'Two Buttons', lines: [
          tell('Your top button is gone. So is the spoon. So, now that you look, is one of your laces.'),
          tell('It has the face of somebody who is every bit as shocked as you are.'),
          say('odd', 'Do not look at me. I only take the ones that are lost.'),
          tell('By evening everything is back: the lace, the spoon, the button. There are two buttons. One of them is a good deal nicer than yours was.'),
        ],
      },
      {
        title: 'One Dry Boot', lines: [
          tell('It is raining hard, and there is nowhere to go. It stands next to you and stares straight ahead.'),
          tell('Then the hat tilts. It is not much. It is enough to keep one of your boots dry.'),
          tell('You say thank you. It says something so rude that a gull gets up and leaves.'),
          tell('It does not move until the rain is over, and by then it is wet all down one side.'),
        ],
      },
    ],
    page: {
      hint: 'Several words on this page have been crossed out by somebody polite.',
      text: 'I wrote down everything it ever called me, and it filled two notebooks. Then I was ill for a week. It stood at the end of the bed and was civil, and I have never been so frightened. On the eighth day I got up. It looked at me for a while, and then it said something about my hair. I had to go and stand outside for a minute.',
    },
  },
  mangrave: {
    nature: 'protective', food: 'plum', gift: 'whistle', loves: 'play', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'You lay a hand on the bark. Some time later there is a root behind you, very like an arm.',
      feed: 'It plants the snack. It is thinking of next year, and of you being hungry then.',
      play: 'You turn round, and it is a tree. You look away. You turn round, and the tree is much nearer.',
      talk: 'It has heard every story there is. It leans in for yours, in case you tell it differently.',
      rest: 'You sleep between two of its roots. It rains all night, everywhere but there.',
      gift: 'It hangs the present in its highest branch, so that the moon can have a look as well.',
      practise: 'It lifts one root. It thinks about it until dark. It puts it down, and the target is grateful.',
    },
    refuses: 'It will not hit anything younger than itself. It has looked round, and there is nothing older.',
    talk: [
      'It is very polite to you. It has taken you for your grandmother.',
      'It has worked out that you are not your grandmother. It seems happy to start again.',
      'It only ever walks when nobody is watching. Today it took a step, and you were.',
      'One leaf turns over to the silver side. You had not told it anything. It had told you.',
    ],
    emote: { name: 'Just a Tree', text: 'Stands perfectly still, one step to the left of where it was.' },
    idle: { name: 'Leaf by Leaf', text: 'A single leaf turns over, listens, and turns back.' },
    greeting: { name: 'Nearer Than Before', text: 'You look up, and it is a step closer, and seems to have nothing to say about that.' },
    accessory: { name: 'Paper Crown', text: 'Folded by a child, and it has not swayed in the wind since.' },
    skin: { name: 'Every Leaf Turned', text: 'Silver leaves over charcoal bark, and a pale blue flame in the lantern.' },
    voice: { name: 'Old Ship', text: 'The creak of a very large boat that is not worried.' },
    errand: {
      title: 'Not So Fast', need: { memory: 'long', target: 5 },
      text: 'Everybody fights in such a hurry. It would like to do it properly, with time to look round. Win 5 battles that reach round 8.',
      done: 'It thinks the matter over until the stars are out. Then it takes a step towards you, its second this year. People come out of their houses to look.',
    },
    scenes: [
      {
        title: 'Ninety-Nine, a Hundred', lines: [
          tell('Moth is counting to a hundred behind the boathouse, and you have found nowhere to hide.'),
          tell('Without a sound, a curtain of roots comes down all round you. One of them is just the right height to sit on.'),
          say('moth', 'That tree was not there at ninety. I will go and look somewhere else first, to be fair.'),
          tell('Above you all the leaves are trembling. There is no wind. It is trying as hard as it can not to laugh.'),
        ],
      },
      {
        title: 'By Lantern Light', lines: [
          tell('Long after midnight something creaks. The old lantern comes down out of the branches, on the end of a twig, until it is level with your face.'),
          tell('It looks at you by the light of it. It takes its time, the way you do with a thing that you mean to remember.'),
          tell('You wonder how many faces it has done this with. All of them are still in there, you think. It is not a tree that loses things.'),
          tell('The lantern goes up again. It hangs a little further to the left now, so that the light falls where you sleep.'),
        ],
      },
    ],
    page: {
      hint: 'Turn this page over. The other side is silver.',
      text: 'I asked if it minds, living so long, with everybody going. It took until spring to answer. Then it moved one root, and under it were a child\'s shoe, a blue cup, a pipe, and a bare patch, swept clean, about as wide as my two hands. So it does not mind. It makes room. I have not decided what to put there. It says that there is no hurry.',
    },
  },
};
