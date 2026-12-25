import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const STONE: Record<string, Companion> = {
  cairnlet: {
    nature: 'shy', food: 'plum', gift: 'whistle', loves: 'practise', dislikes: 'gift', home: 'drybell',
    acts: {
      pet: 'You put a hand on it and leave it there. After a minute it starts breathing again.',
      feed: 'You look away. When you look back the snack is gone, and the pile has one more stone in it.',
      play: 'You search for an hour. It was the heap you leaned on to think. It is terribly pleased.',
      talk: 'You use short sentences. It uses none. It is the best talk either of you has had all week.',
      rest: 'You lean on it and close your eyes. It does not wobble once until you wake up.',
      gift: 'The wind gets into the whistle, and you both look round to see who did that.',
      practise: 'You say "here, please". Nobody has ever told it anything so kind. It is still there after dark.',
    },
    refuses: 'It holds its breath, and is only stones until you look at something else.',
    talk: [
      'It is a heap of stones. It would like you to go on thinking so.',
      'It has moved. It is closer than it was, and is looking hard at the wall to put you off.',
      'It asked whether you need a corner. It asked in a very small voice, and then it was a heap again.',
      'It goes on breathing when you look at it now. It has not noticed. Please do not mention it.',
    ],
    emote: { name: 'Nobody Here', text: 'Holds its breath, and becomes part of the view.' },
    idle: { name: 'One Stone Over', text: 'Shifts one stone, listens, and shifts it back.' },
    greeting: { name: 'One Step Closer', text: 'Is standing where you left it, but a little nearer the door.' },
    accessory: { name: 'Chart Hat', text: 'Folded from one of Juno\'s old charts. North is at the front.' },
    skin: { name: 'Sea Mark', text: 'White and red bands, for ships to steer by, with an iron mooring ring in one side.' },
    voice: { name: 'Two Pebbles', text: 'Two stones knocked together, gently, and then a pause, as if to say sorry.' },
    errand: {
      title: 'The Other End of the Line', need: { memory: 'long', target: 5 },
      text: 'The washing line has lost its post, and it would like the job. It does not trust its own wobble yet. Win 5 battles that reach round 8, and it will.',
      done: 'You tie the line on. The wind takes every sheet at once, and pulls. Nothing moves. That evening it asks, in a small voice, whether there is any more washing.',
    },
    scenes: [
      {
        title: 'Where to Stand', lines: [
          tell('Everybody is moving the furniture. It stands in the middle of the yard, and is in the way of each of them in turn.'),
          tell('It begins to wobble. One stone comes loose and rolls off across the yard.'),
          tell('You bring the stone back, and point to the place beside the gate, and say, "There, please."'),
          tell('It is beside the gate all evening. People hang their coats on it. It has never been so happy.'),
        ],
      },
      {
        title: 'One Too Many', lines: [
          tell('Along the beach there is a heap of stones for everybody who is out on the water tonight. The children have counted twice.'),
          tell('There is one heap more than there are boats. It is at the end of the row, holding its breath.'),
          say('isolde', 'Those are for people who are out. Somebody tell that one it is home.'),
          tell('You go and stand next to it. It lets the breath go, and comes in with you, and leaves a gap in the row.'),
        ],
      },
    ],
    page: {
      hint: 'Something is holding down the corner of this page.',
      text: 'Everybody asks how to find one among real stones. Count them, say the old books, and then count again. I do it differently. I sit down on the beach, and I say out loud that I am having a bad day. Then I wait. The real stones stay where they are.',
    },
  },
  quarrat: {
    nature: 'curious', food: 'nut', gift: 'ribbon', loves: 'gift', dislikes: 'pet', home: 'kiln',
    acts: {
      pet: 'It taps your hand all over first, finds nothing loose, and signs it off for use.',
      feed: 'It eats the outside with great attention, and hands back the inside, which was only in the way.',
      play: 'The game is called What Is Behind This. You both win. The wall comes third.',
      talk: 'It asks what you earn. It asks again, slowly. Then it gives you half of a cheese rind.',
      rest: 'It says that its shift ends in four minutes. It is asleep in three, with its nose in your boot.',
      gift: 'It measures the door with your present, and then it measures you with it. You will fit. It nods.',
      practise: 'It goes round the target twice, tapping. Then it leans on one spot, and there is no target.',
    },
    refuses: 'It does not look up. You are standing on the job.',
    talk: [
      'It taps your boot twice, and listens. You are hollow, as far as it can tell.',
      'It tapped you again today. It has found something in there, and will not say what.',
      'It dug a short tunnel from its bed to yours. There was a door. It did not care for the door.',
      'It has stopped asking what is behind you. It went round to look, and it has stayed there.',
    ],
    emote: { name: 'Three Taps', text: 'Knocks on the floor three times, and looks at you until you knock back.' },
    idle: { name: 'Floor Survey', text: 'Taps the ground, listens, and shakes its head at the workmanship.' },
    greeting: { name: 'Up Through the Floor', text: 'Arrives beside you in a small heap of floor, and checks your boots.' },
    accessory: { name: 'Foreman\'s Pencil', text: 'Flat and red, kept behind one ear. Nothing in the house has passed yet.' },
    skin: { name: 'Copper Tooth', text: 'Slate blue above and chalk white below, with one front tooth in bright copper.' },
    voice: { name: 'Works Whistle', text: 'Short, shrill, and exactly on the hour, whichever hour it says it is.' },
    errand: {
      title: 'The Wages Book', need: { memory: 'guards', target: 12 },
      text: 'It has started a wages book, and yours is the only name in it. Break 12 Guards together, and it will pay you.',
      done: 'You are paid one cheese rind, the good end, with some of the cheese still on. It watches you eat it. Then it turns over, and writes your name at the top of the next page.',
    },
    scenes: [
      {
        title: 'A Draught', lines: [
          tell('It wakes you in the night by tapping on the bed. There is a draught, and it has been looking for it.'),
          tell('It has taken out a shelf, part of the wall, and one and a half floorboards. The draught was coming from the window, which was open.'),
          say('tobin', 'Well. Nobody can say that it did not look.'),
          tell('By noon the wall is back, and better. There is a small round window in it now, just where your head is when you wake up.'),
        ],
      },
      {
        title: 'Is Anybody In', lines: [
          tell('You come home late, and sit down on the floor, and do not light the lamp.'),
          tell('There are two taps from underneath. You do not answer. After a while there are two more, very soft.'),
          tell('You tap once with your heel.'),
          tell('It goes all the way round by the door. It wipes its feet, which it has never done before, and sits down next to you in the dark.'),
        ],
      },
    ],
    page: {
      hint: 'Somebody has chewed through to this page from the cover.',
      text: 'I had a line in the book for everything I ever paid it, and I was proud of that, until I turned the book over. It had been keeping the other side. One lunch, shared. One lamp, held. One bad winter, sat up with. It had added up the two columns, and written underneath that we were even. I have checked the sum. I am a long way behind.',
    },
  },
  amethowl: {
    nature: 'curious', food: 'root', gift: 'marble', loves: 'play', dislikes: 'practise', home: 'stillwater',
    acts: {
      pet: 'It considers the pat. About an hour later it leans into the place where your hand was.',
      feed: 'It chews until evening. Then it says that yes, on the whole, that was food.',
      play: 'It is your move. It has been your move since Sunday. It is enjoying this more than it can say.',
      talk: 'It asks you one question. You take it home with you, and at two in the morning you are still up.',
      rest: 'It does not sleep. It watches you do it, all night, in case there is a trick to it.',
      gift: 'It turns the present round once. This takes an hour. There was something on the back, it seems.',
      practise: 'It has gone through the whole bout in its head. You both did well. There is no need to get up.',
    },
    refuses: 'It has thought this through to the end, and you did not enjoy it. So, no.',
    talk: [
      'It turns its head to look at you. By the time it has finished, you are somewhere else.',
      'It has been looking at you since Tuesday. It has got as far as your left sleeve.',
      'It asked how you were. You said "fine". It went on waiting.',
      'It says that it finished working you out some time ago. It has only gone on looking because it likes to.',
    ],
    emote: { name: 'Slow Nod', text: 'Nods, once. It began before you came in.' },
    idle: { name: 'All the Way Round', text: 'Turns its head in one full circle, to see whether anything has been moved.' },
    greeting: { name: 'As I Was Saying', text: 'Turns to you, and answers what you asked last time.' },
    accessory: { name: 'Borrowed Nest', text: 'A small bird built it up there one afternoon. It has not liked to say anything.' },
    skin: { name: 'Cold Tea', text: 'Brown and cream stone, amber crystals, and a ring on one shoulder where somebody stood a cup.' },
    voice: { name: 'Singing Glass', text: 'One long clear note, like a wet finger going round the rim of a glass.' },
    errand: {
      title: 'Your Move', need: { care: 'play', target: 4 },
      text: 'It has begun a game with you on the windowsill. There are nine squares, one marble, and no rules that you know of. Play with it 4 times, so that it can finish.',
      done: 'On the last evening it looks at the board until the lamp burns down. Then it pushes the marble over to your side. That was the rule. Whoever understands the other one first has to give them something.',
    },
    scenes: [
      {
        title: 'What Time Is It', lines: [
          tell('You ask it what time it is. It looks at you. It looks at the sky. You see that it is taking this seriously, and you go to bed.'),
          say('orla', 'I asked it that once. It told me nine days later. It was right to the second, and it had allowed for the nine days.'),
          tell('In the morning there is an answer on the windowsill, scratched very small. It says: too late for you to be up.'),
        ],
      },
      {
        title: 'What It Counts', lines: [
          tell('There is a row of neat little scratches on your doorpost. There are more of them than there are days since you met.'),
          tell('You ask what it has been counting. It thinks for some time about whether to tell you.'),
          tell('That evening somebody drops a pie, and you laugh until you have to sit down.'),
          tell('It reaches over to the doorpost, and makes one more scratch.'),
        ],
      },
    ],
    page: {
      hint: 'This page took eleven years to write.',
      text: 'I asked it the big question when I was young. It looked at me, and went on looking, and I lost patience, and went away and had a life. Last week I climbed up again to tell it not to trouble, since it did not matter to me any more. It nodded. It said that this was the answer, and that it had been hoping I would get there without help.',
    },
  },
  tumbleslate: {
    nature: 'playful', food: 'nut', gift: 'pebble', loves: 'play', dislikes: 'rest', home: 'vane',
    acts: {
      pet: 'You go with the slates, from the top down. Somebody once went against them, and now wears a glove.',
      feed: 'It eats on the way up. The way down is no place for a snack, as you have both found out.',
      play: 'Down it goes, with a whoop. You clap. It is already walking back up, so that you can clap again.',
      talk: 'It tells you about the hill. You know the hill. You were there. It seems that you missed the best bits.',
      rest: 'It lies down on a slope, so it lies down for about a second. You find it at the bottom, quite refreshed.',
      gift: 'It takes your present up the hill with it. Something as good as this ought to have a turn.',
      practise: 'The first hit is nothing much. By the fifth, people have begun to move the furniture.',
    },
    refuses: 'Stop? Now? It has only just got going. It comes past again, to show you what it means.',
    talk: [
      'It went by. It said something, but it was upside down at the time.',
      'It went by twice. Both times it was looking at you.',
      'It asked you to wait at the bottom. It goes better, it says, when there is somebody at the bottom.',
      'It was going beautifully, and it stopped, because you had. It has never told anyone what that costs.',
    ],
    emote: { name: 'Whole Wheel', text: 'Tucks in its nose, goes once round you, and unrolls with its arms out.' },
    idle: { name: 'Eyeing the Slope', text: 'Puts a pebble down to see which way it rolls, and looks hopeful.' },
    greeting: { name: 'Cannot Stop', text: 'Comes at you very fast, says so, goes past, and walks back.' },
    accessory: { name: 'Chimney Pot', text: 'Red clay, a little chipped. It came off the same roof, and is still getting over it.' },
    skin: { name: 'Wet Slate', text: 'Blue black and shining, with a line of green moss, like a roof after the rain.' },
    voice: { name: 'Loose Tiles', text: 'A dry rattle that runs right along the roof and ends in a laugh.' },
    errand: {
      title: 'Room for Two', need: { care: 'play', target: 5 },
      text: 'It has been down every hill there is, and always by itself. It wonders what that would be like with two. Play with it 5 times, and wear something old.',
      done: 'The fifth time, you go too. It is dreadful. There is sky, there is grass, there is a gate that nobody had mentioned. You lie at the bottom with a marigold in one ear. Once more, says somebody. It was you.',
    },
    scenes: [
      {
        title: 'Very Good Sign', lines: [
          tell('At the bottom of the hill there is a flower bed. There was one on Monday, at least. There has been one several times since.'),
          say('moth', 'I put up a sign that says STOP. It told me that it is a very good sign. It read it on the way past.'),
          tell('Next day it comes down with a sack on its back. It is being careful. It only goes through the fence.'),
          tell('There are bulbs in the sack. It plants every one of them, in two neat halves, with a gap in the middle just as wide as itself.'),
        ],
      },
      {
        title: 'The Hard Half', lines: [
          tell('You have had a bad fall, of the kind that does not show. You are at the bottom, and you cannot see the point of the hill.'),
          tell('It sits down next to you. It does not roll anywhere all day. You can hear what that costs it, like a clock that has been asked to wait.'),
          tell('Towards evening it gets up, takes one step, and looks round. You get up as well. It takes another.'),
          tell('This part it knows. It has done it ten thousand times, and never once mentioned to anybody that it is the hard half.'),
          tell('It is dark when you reach the top. It looks down the hill, and then at you. Only if you feel like it, it seems to say.'),
        ],
      },
    ],
    page: {
      hint: 'This page has rolled all the way to the back of the book.',
      text: 'I used to stand and watch it go down, and shout. Everybody does. Now that my knees are bad I have begun to watch the other part. There is no whoop, and nobody is looking. There is only Tumbleslate, on the path, with its head down, humming. I asked what there was to hum about. It was sorry for me, I think. "Hill," it said.',
    },
  },
};
