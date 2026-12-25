import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const LUMEN: Record<string, Companion> = {
  lampinch: {
    nature: 'shy', food: 'kelp', gift: 'posy', loves: 'talk', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'It comes out to be polite, goes back in to be shy, and comes out again because that was nice.',
      feed: 'It takes the snack inside, sets a place, and eats where you can see it, so that you have company.',
      play: 'You pull faces at each other through the glass. It laughs so much that the light flickers, and then it blushes.',
      talk: 'It writes its answers on the steamed glass, and rubs out the ones that sound too keen.',
      rest: 'It turns the lamp down to where you can still find your boots, and asks if that is too much.',
      gift: 'It puts the present in the window, facing out, and goes round to see how it looks from the road.',
      practise: 'It takes one swing, hears a cup fall over indoors, and has to go in and see to it.',
    },
    refuses: 'The light goes down. There is a sound of small furniture being moved against a door.',
    talk: [
      'It waves. Then it remembers that waving leads to conversation, and it is gone.',
      'There is a doormat out today. It says WIPE. Under that, much smaller, it says PLEASE, and under that, SORRY.',
      'You knocked, and for the first time the light went up and not down.',
      'You do not have to knock any more. It told you so through the door, and then it left the door open.',
    ],
    emote: { name: 'Wave and Hide', text: 'Waves with great courage, and is gone before you can wave back.' },
    idle: { name: 'Dusting the Lamp', text: 'Polishes one small spot, stands back to look, and polishes it again.' },
    greeting: { name: 'Light in the Window', text: 'Turns the lamp right up when it sees you, and then down again, to something more dignified.' },
    accessory: { name: 'Little Curtain', text: 'Blue check cotton on a brass rail, worn across the brow. It closes in an emergency.' },
    skin: { name: 'Winter Window', text: 'Slate blue and snow white, with frosted glass and a red light behind it.' },
    voice: { name: 'Next Room Voice', text: 'Small, clear and polite, as if it came through a wall.' },
    errand: {
      title: 'Company for Supper', need: { care: 'feed', target: 3 },
      text: 'It would like to have a guest to supper, and has got as far as worrying about it. Feed it 3 times, so that it can rehearse with you.',
      done: 'The real supper is on the fourth evening. There are two plates, and a folded napkin. The guest it has been so nervous about, it turns out, is you.',
    },
    scenes: [
      {
        title: 'Two Hours of Moth', lines: [
          tell('Moth sits down in front of it and starts to talk. The light goes down at once. Moth does not take this as a sign.'),
          say('moth', 'It is a very good listener. I have told it about my tooth and all of the stairs. Is anybody in there?'),
          tell('A note is passed out through the smallest possible gap. It says YES.'),
          tell('Moth has kept the note. It is in the pocket for important things, and has been unfolded so often that it is in two halves.'),
        ],
      },
      {
        title: 'The Middle of Everything', lines: [
          tell('You are late. The weather is bad, the path has gone, and ahead of you there is one light, where there is no house.'),
          tell('It is standing out in the open, in the middle of everything, with the wind going through it. It hates the middle of everything.'),
          tell('It does not wave, and it does not hide. It turns round and walks in front of you the whole way, with the lamp as high as it goes.'),
          tell('At the door it becomes shy again, all at once, and has to be given a biscuit.'),
        ],
      },
    ],
    page: {
      hint: 'Breathe on this page. Somebody has written on it with one claw.',
      text: 'You can only read this while it is cold, so I will be quick. I was sure that it hid because it was afraid of us. It is, a little. But I have seen what it does in there. It trims the wick, wipes the glass, and turns the light to face the road. All its life it has looked after people from the only place where it felt brave enough.',
    },
  },
  prismite: {
    nature: 'playful', food: 'kelp', gift: 'ribbon', loves: 'gift', dislikes: 'pet', home: 'stillwater',
    acts: {
      pet: 'It ducks, jabs, sees that it was only you, and lets you go on with great dignity.',
      feed: 'It punches the snack into crumbs, and eats them in order of colour. You had not known there was an order.',
      play: 'It has won. You are not sure what the game was, or when it started, but the smile is enormous.',
      talk: 'It tells you what colour the wind is today. There is no word for it, so it uses its elbows.',
      rest: 'It shuts its eyes, and there are colours in there too. It has to tell you about them. It takes all night.',
      gift: 'It holds the present up to the sun, turns it, gasps, and punches you on the arm with gratitude.',
      practise: 'One, two, and four. You ask what became of three. Three, it says, was too fast for you.',
    },
    refuses: 'It ducks. Something in it always ducks. It puts both fists up, smiling, and says sorry with one of them.',
    talk: [
      'Both fists up, and a huge smile. You are not sure which of them to answer.',
      'It says that you are a good colour. It will not say which. You would not have heard of it.',
      'It has found a stone that is nearly your colour. It takes it everywhere, and is cross with it for being only nearly.',
      'You ask if your colour ever changes. Only when you are sad, it says, and shows you both fists. It is still looking for whoever does that.',
    ],
    emote: { name: 'Fists Up, Smiling', text: 'Both fists in the air, a bounce, and one foot in the wrong place.' },
    idle: { name: 'Counting to Four', text: 'Jabs at the air, one, two, four, and goes back to the one it liked best.' },
    greeting: { name: 'Hello, Jab, Jab', text: 'Two quick knocks on your boot, which is how you know that you were missed.' },
    accessory: { name: 'Champion\'s Headband', text: 'A strip of yellow cloth, knotted behind. It won it from you, in a match you do not remember.' },
    skin: { name: 'No Name For It', text: 'Violet that turns green when it moves, with fists of clear glass.' },
    voice: { name: 'Tapped Window', text: 'Every shout ends on one clear note, as if somebody had knocked on a pane.' },
    errand: {
      title: 'Room on the List', need: { memory: 'guards', target: 10 },
      text: 'It keeps a list of things that were standing up when it arrived. There is room for ten more at the bottom. Break 10 Guards.',
      done: 'It reads you the whole list, which takes until dark. The last line is not something that it knocked over. It is you, and after your name it has put: still standing, good.',
    },
    scenes: [
      {
        title: 'Orla\'s Open Column', lines: [
          tell('Orla asks it how many colours there are in the evening sky. It is for her records. She has ruled a column.'),
          say('orla', 'It got to sixty, and now it is crying. Is that a colour, or a complaint?'),
          tell('It taps her sleeve with one fist, quite gently, and points to a place just above the water.'),
          tell('Orla looks for a long time. She does not write anything down. She does not close the column, either.'),
        ],
      },
      {
        title: 'One Grey Morning', lines: [
          tell('You wake up low, for no reason, and do not mention it. It takes one look at you and puts its fists down.'),
          tell('It is gone for an hour. It comes back with a wet stone, a bottle end, a leaf and a button, and lays them round you in a ring.'),
          tell('They all look grey to you. It moves the leaf a little to the left, and stands back.'),
          tell('You cannot see what it has made. You can see its face while it looks, and that turns out to be the same thing.'),
        ],
      },
    ],
    page: {
      hint: 'This page looks blank. You have been told that it is not.',
      text: 'I asked how it could bear to see so much more than the rest of us, and have nobody to tell. It thought about this, which it does with its fists. Then it took me down to the pools, and put my hand in the water, and waited until the light came through my fingers. That one, it said, more or less. You have been carrying it about the whole time.',
    },
  },
  halcyora: {
    nature: 'affectionate', food: 'root', gift: 'pebble', loves: 'practise', dislikes: 'rest', home: 'vane',
    acts: {
      pet: 'It leans on your hand so hard that it falls over. It stays there. You may continue.',
      feed: 'It eats and sings at the same time. Some of the song lands on you. It is not sorry.',
      play: 'It drops a feather on your head, flies round, and comes back to ask who could have sent it.',
      talk: 'It tells you about tomorrow, and the day after. You ask about today. Today, it says, has you in it.',
      rest: 'It lies down next to you and is quiet for a minute. It would like you to know that it was a whole minute.',
      gift: 'It sits on the present to keep it warm, and will not get up. It has a good feeling about this one.',
      practise: 'Up, stretch, sing, and again. The sun is not out yet. The sun, it says, is not taking this seriously.',
    },
    refuses: 'Lie down, now? It is nearly morning. There was a morning only yesterday, and look how well that went.',
    talk: [
      'It has known you for four minutes, and has already told you the weather for the whole week.',
      'It has started on a nest. It is using your coat. You are still wearing the coat.',
      'It gave you the wrong forecast today, on purpose, so that you would stay in.',
      'It woke you in the dark, and did not sing. It only wanted to see that you were there before it told the sun.',
    ],
    emote: { name: 'Three Clear Notes', text: 'Opens its wings, sings, and looks up to see if the sky was listening.' },
    idle: { name: 'Combing the Halo', text: 'Puts every feather straight except one, which it has given up on.' },
    greeting: { name: 'Good Morning Again', text: 'Sings you good morning, whatever the time is, and lands on you rather hard.' },
    accessory: { name: 'Pocket Weathervane', text: 'Small, brass, and worn on top. It points at you, which the wind cannot explain.' },
    skin: { name: 'Night Shift', text: 'Midnight blue and silver, with a crescent moon where the halo was.' },
    voice: { name: 'Its Quiet Voice', text: 'Half as loud. It is so proud of this that it tells everybody, at the old volume.' },
    errand: {
      title: 'The Fourth Note', need: { care: 'practise', target: 4 },
      text: 'Its song has three notes, and it has thought of a fourth. It cannot do all of them alone. Practise with it 4 times.',
      done: 'The next morning it sings three notes, stops, and looks at you. You sing the fourth, badly. The sun comes up anyway. It never doubted either of you.',
    },
    scenes: [
      {
        title: 'Four in the Morning', lines: [
          tell('It is four in the morning, and it is singing under Isolde\'s window. A window opens. You prepare to apologise.'),
          say('isolde', 'I was awake. I am always awake at this hour. Nobody has ever sung to me about it.'),
          tell('It takes this as an invitation. It sings her the whole of Thursday, and some of Friday.'),
          tell('When you pass by the next evening, there is a saucer on the sill, with a crust on it, put out early.'),
        ],
      },
      {
        title: 'A Lovely Day', lines: [
          tell('It promised you a fine day. It rains from breakfast on, hard, and sideways.'),
          tell('It sits with its back to you, and the halo has gone flat. It has only been wrong once before, and it does not talk about that one.'),
          tell('So you put on your coat, and go out, and stand in the rain, and say what a lovely day it is.'),
          tell('It looks at you as if you were ill. Then it comes and stands next to you, soaked, and sings as though the whole thing had been its idea.'),
        ],
      },
    ],
    page: {
      hint: 'This page is warm, as if something had been sitting on it.',
      text: 'I used to beg it to let me sleep. Then I was away for a winter. I slept until noon, and nobody told me a thing about the weather. The night I came back I stood below the ledge at four in the morning, in the dark, and waited. It sang. It had sung every day, they told me, facing the path, in case I was early.',
    },
  },
};
