import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const SPARK: Record<string, Companion> = {
  hopfuse: {
    nature: 'playful', food: 'kelp', gift: 'marble', loves: 'talk', dislikes: 'rest', home: 'drybell',
    acts: {
      pet: 'You get one pat in as it goes by. It comes past again, slower, in case you had another.',
      feed: 'It runs off with its share and leaves a trail of crumbs, so that you can find out where it went.',
      play: 'It wins. Then it comes back and runs the last bit again beside you, so that you can win it too.',
      talk: 'You get one sentence to a lap. It comes back for every one of them, and never misses the end.',
      rest: 'It sits down. It lies down. It has now done both kinds of resting, and asks what is next.',
      gift: 'It races your present to the bottom of the hill, and waits there for the present to catch up.',
      practise: 'It hits the target, runs round the back, and hits it again before the target has heard about it.',
    },
    refuses: 'It is very sorry. It says so from the far end of the field.',
    talk: [
      'It said hello. You said it too, but by then there was nobody there.',
      'It came back to hear the end of what you were saying. Then it came back to hear it again.',
      'It tells you about its day in pieces, one to a lap. You have learned to put them in order.',
      'It walked you home tonight. It walked. It took hours, and it said goodbye to you at every gate.',
    ],
    emote: { name: 'Back Already', text: 'Leaves on the left, and comes in from the right.' },
    idle: { name: 'Waiting Badly', text: 'Stands still for one whole breath, rattling like the lid of a pot.' },
    greeting: { name: 'Both Ends at Once', text: 'Meets you at the gate, at the door, and twice in between.' },
    accessory: { name: 'Clover Wreath', text: 'Green leaves and white flowers, for winning. It gets eaten on the way home, so there has to be another race.' },
    skin: { name: 'Night Runner', text: 'Midnight blue with one white stripe, and a tail like a small comet.' },
    voice: { name: 'From Over There', text: 'It starts on your left, and the end of it comes from the gate.' },
    errand: {
      title: 'The Slow Way Up', need: { visit: 'drybell', target: 1 },
      text: 'It has been up the hill below the Drybell tower a hundred times, and it has never seen it. Go back to Drybell Cay with it, and walk.',
      done: 'It takes all day. There is a bench. There is a blue gate, and a goat, and it had no idea about the goat. At the top it stands next to you, looking down at the path, and for once it is not at the other end of it.',
    },
    scenes: [
      {
        title: 'The Good Blanket', lines: [
          tell('There are three small burnt holes in your blanket. They are still warm, and they lead towards the door.'),
          tell('Much later it comes back with a blanket. It is a better one than yours, and it has a name sewn into it.'),
          say('odd', 'Lost property: one blanket. Reported four minutes ago, by the person who was under it.'),
          tell('You take it back together. It runs on ahead, so as to start being sorry in good time.'),
        ],
      },
      {
        title: 'Nearly Ready', lines: [
          tell('You put the kettle on, and say that the tea is nearly ready, and it sits down to wait.'),
          tell('There is no tea. It worked that out weeks ago. It has never let on.'),
          tell('It leans on you, and its eyes close, and it sparks a little as it goes.'),
          tell('You do not drink any tea that evening. You boil the kettle four times.'),
        ],
      },
    ],
    page: {
      hint: 'This page keeps turning over by itself.',
      text: 'Do not ask it to stay. I made that mistake with my first. It will try, to please you, and it will be miserable at it. Leave the gate open instead, and a lamp on, and count how often it comes by. Here is a creature that could be anywhere in the world by supper time. Look where it keeps being.',
    },
  },
  filabee: {
    nature: 'affectionate', food: 'kelp', gift: 'ribbon', loves: 'talk', dislikes: 'play', home: 'lanternmire',
    acts: {
      pet: 'It is so pleased that it glows, and you have to do the rest of it with your eyes shut.',
      feed: 'It eats half, and carries the other half off to somebody who may not have had any.',
      play: 'It plays until the game is finished. It would like to know who decides that, and when.',
      talk: 'You say one kind thing, and the whole room gets brighter. So that is where you left your keys.',
      rest: 'It hangs above your pillow and hums the last bit of the day, so that it gets done properly.',
      gift: 'It carries your present round the house to show everybody, including the stove, and then shows you.',
      practise: 'You strike, and it counts. When you stop at nine it hums at you, politely, until there are ten.',
    },
    refuses: 'Its light goes down to almost nothing. It would rather be getting on.',
    talk: [
      'It hums in the corner with its light turned low, in case you are somebody who shouts.',
      'It has found your mending basket. It has not said anything. One sock is done.',
      'It keeps close to your ear while you work. When you sigh it sighs too, a little higher, to make a chord.',
      'You said nothing at all today, and it lit up anyway. It was only that you had come in.',
    ],
    emote: { name: 'Turned Right Up', text: 'Hums, swells, and shines until everybody has a shadow.' },
    idle: { name: 'One More Rub', text: 'Polishes a bit of air, holds it up to its own light, and does it again.' },
    greeting: { name: 'Light in the Hall', text: 'Is lit before you reach the door, so that you can find the key.' },
    accessory: { name: 'Pleated Lampshade', text: 'Cream silk with a fringe, for evenings when it does not want to show off.' },
    skin: { name: 'Old Window', text: 'Ruby and blue glass, dark lead between the panes, and a thread inside that burns white.' },
    voice: { name: 'Cello Hum', text: 'The same tune, an octave down. The cups on the shelf join in.' },
    errand: {
      title: 'Half a Letter', need: { care: 'talk', target: 4 },
      text: 'It found a letter in your drawer that stops in the middle of a line, and now it cannot settle. Talk with it 4 times, until you know how the letter goes on.',
      done: 'You write the rest by its light, which is steady the whole way through. It never asks who the letter is to. You sign it, and the light goes out, quite suddenly, and it is asleep.',
    },
    scenes: [
      {
        title: 'The Lid', lines: [
          tell('You snap at it. You did not mean to. It had been a long day, and the lid was stuck.'),
          tell('It goes dark at once, and so does the room. Then you hear it, over by the table, still trying to get the lid off for you.'),
          say('nettie', 'Say something nice, love. It hardly matters what. I once did it with the weather.'),
          tell('You say that it has a very good hum. One small light comes on, and the two of you have another look at the lid.'),
        ],
      },
      {
        title: 'The Post That Hummed', lines: [
          tell('You are late, and the fog is down, and every post on the road looks like the last one.'),
          tell('There is a light on one of them. When you get there it hums, and flies on, and settles on the next.'),
          tell('It does this for two miles. It goes at your speed, not at its own.'),
          tell('On your own doorstep it goes quite dim, and waits. You tell it what a good job that was, and you take your time over it.'),
        ],
      },
    ],
    page: {
      hint: 'You can read this page in the dark, and nobody has said why.',
      text: 'They say that praise is what makes it shine, and that it must be vain. So I tested that. I praised it, and it shone. I praised the stove, and it shone. I praised the soup of a man it had never met, and it lit up the kitchen, the stairs and half the yard. It does not have to be about itself. It is only glad that somebody said so.',
    },
  },
  coilossus: {
    nature: 'protective', food: 'plum', gift: 'pebble', loves: 'rest', dislikes: 'gift', home: 'kiln',
    acts: {
      pet: 'It holds still for this, the way a statue would. It also hums, and has not noticed that.',
      feed: 'It says "no, thank you", because statues do not eat. There are crumbs all down its front.',
      play: 'It asks which part of the game it should hold. You give it the score. Nobody will drop that now.',
      talk: 'It says good morning. It is evening, but it thought of it at breakfast and has been keeping it safe.',
      rest: 'You say that it may stop now. It puts the whole day down, carefully, and sits beside it.',
      gift: 'The pebble is stone, and it is warm. It looks at that, and then for some time at its own hand.',
      practise: 'You hit it, and it thanks you. It asks whether you would like that one back. You would not.',
    },
    refuses: 'It hands this back to you, polished. Statues do not own things.',
    talk: [
      'It asks whether you have come about the order. It is ready to be collected.',
      'It has observed that people do not often talk to statues. It thinks that you may be lonely.',
      'It asked what you do when nobody has told you to do anything. It was asking for somebody else, it said.',
      'It said "I would like" today. It stopped, went back, and said it again slowly, to see if it would hold.',
    ],
    emote: { name: 'Ready to Hold', text: 'Puts out both hands, in case there is something.' },
    idle: { name: 'Snail Crossing', text: 'A snail goes over one shoulder. It keeps still until the snail is across.' },
    greeting: { name: 'Still Got It', text: 'Says good morning, and shows you the thing you once asked it to hold.' },
    accessory: { name: 'Straw Sun Hat', text: 'A wide one. It asked whether statues may wear a hat, and you said yes.' },
    skin: { name: 'Left in the Garden', text: 'White marble and green copper, with ivy that has got as far as one shoulder.' },
    voice: { name: 'Polite Gong', text: 'One deep clang, held back at the last moment so as not to wake anybody.' },
    errand: {
      title: 'The Gutter', need: { care: 'rest', target: 4 },
      text: 'It has been holding up your gutter since the day it moved in, and it does not know how one stops. Rest with it 4 times, and show it how that is done.',
      done: 'It lets go of the gutter, one finger at a time. The gutter stays up. It looks at that for a while. "Then what was I for?" it asks. You move over, and it thinks about it, and sits down.',
    },
    scenes: [
      {
        title: 'One Cup of Tea', lines: [
          tell('You give it your cup, and go to answer the door. Then there is one thing, and then there is another.'),
          tell('It is dark when you remember. It is standing on the same spot, in the rain, with one hand held flat over the cup.'),
          say('perrin', 'It asked me whether tea goes off. I did not know what to tell it.'),
          tell('You drink the tea. It is as cold as the sea, and there is not a drop of rain in it.'),
        ],
      },
      {
        title: 'The Mistake', lines: [
          tell('There is frost tonight. It asks, carefully, what a snail would want if it were cold.'),
          tell('You say that a snail would look for somebody warm to sit on.'),
          tell('It thinks about this for a long time. It says that the snail must have made a mistake.'),
          tell('It does not move until morning, so that the snail will not find out.'),
        ],
      },
    ],
    page: {
      hint: 'A delivery note has been used as a bookmark here, and forgotten.',
      text: 'There were twelve notes, one for each figure. They say how tall, and how heavy, and what it is made of. At the bottom there is a space for anything else that the customer ought to know. On eleven of them it is empty. On the twelfth the mason has written: this one says good night to me. I have not told the office. Please say it back.',
    },
  },
  fizzard: {
    nature: 'playful', food: 'nut', gift: 'whistle', loves: 'practise', dislikes: 'gift', home: 'kiln',
    acts: {
      pet: 'You stroke it along the paper, in the direction of the stars. It ticks. You do it more slowly.',
      feed: 'It eats, turns red, holds its breath, and lets out one very small spark. Everybody claps.',
      play: 'It counts down from ten, and you run. That is the game. It has got to three. It always gets to three.',
      talk: 'It asks what you thought of the show. There has not been a show. You say that you enjoyed the waiting.',
      rest: 'It lies down, a sensible distance from the stove. It looks at the stove. It is a slightly less sensible distance now.',
      gift: 'It asks you to open it, and not to tear the paper. It watches the whole thing from behind a chair.',
      practise: 'Crouch, shut the eyes, breathe in, and wait. It does this forty times. The waiting is coming on beautifully.',
    },
    refuses: 'It looks at the wrapping, and at its own, and at your hands. It would sooner that nothing was opened.',
    talk: [
      'It asked you to stand back. You did. It asked you to stand back a little more.',
      'It says that it will be tonight. It said so yesterday as well. You have started to bring a chair.',
      'It is not sure that it will be any good. It has never told anybody that. It told your sleeve.',
      'It knows now what it has been saving it for. It will not say. It keeps looking at you, and smoothing its paper.',
    ],
    emote: { name: 'Big Finish, Soon', text: 'Crouches, counts, jumps, and bows for something that is still to come.' },
    idle: { name: 'Where Is the Fuse', text: 'Goes round after its own fuse, finds it, and wishes that it had not.' },
    greeting: { name: 'It Has Started', text: 'Sees you, gives off three sparks, and says that those were not it.' },
    accessory: { name: 'Safety Bucket', text: 'Red tin, worn upside down. It was full of sand until somebody saw what a good hat it was.' },
    skin: { name: 'Grand Finale', text: 'Midnight blue, candy pink and gold stars, saved up for the last minute of the show.' },
    voice: { name: 'Whistle, No Bang', text: 'It goes up, and up, and up, and then it says excuse me.' },
    errand: {
      title: 'Seats at the Back', need: { memory: 'knockouts', target: 10 },
      text: 'It wants the last row to be able to see, and for that, everybody in front has to be lying down. Knock out 10 foes, and it will show you something.',
      done: 'You are given the chair. The lamps are turned down. It crouches, it counts, and one green spark goes up, quite slowly, and comes down on your knee. It asks if that was too much.',
    },
    scenes: [
      {
        title: 'To Begin at Nine', lines: [
          tell('It has put up a notice, so half the atoll has come, with cushions. It is to begin at nine.'),
          tell('At nine it crouches. At ten it is still crouching, and somebody passes round a pie. By eleven people are telling stories.'),
          say('tobin', 'I have not sat next to my neighbour for six years. Tell it to take its time.'),
          tell('At midnight it opens one eye, and says that perhaps it is not tonight. What a pity, says everybody. They will have to come again tomorrow.'),
        ],
      },
      {
        title: 'The Burnt Soup', lines: [
          tell('It is no day in particular. It has rained, and you burnt the soup, and the two of you are laughing about the soup.'),
          tell('It stops. It looks at you, and at the pot, and out at the dark. It looks like somebody who has just remembered a name.'),
          tell('It does not ask you to stand back. It takes you by the sleeve, out on to the step, and shuts its eyes.'),
          tell('It is gold. It goes up and up, and it lights the yard, and the gate, and your face. It is not looking at the sky.'),
        ],
      },
    ],
    page: {
      hint: 'Please do not bring a candle too close to this page.',
      text: 'I had a cupboard of good things that I was keeping for best: a cloth, six glasses, a bottle. Best never came, and the moths got the cloth. I told Fizzard about it, and it went quite pale. That night it let off something small and pink in my kitchen, on a Wednesday, for no reason. We drank the bottle, out of the good glasses.',
    },
  },
  reelectric: {
    nature: 'mischievous', food: 'mint', gift: 'ribbon', loves: 'play', dislikes: 'pet', home: 'vane',
    acts: {
      pet: 'You get a shock, a small one. It is as startled as you are, and then it looks to see if you will do that again.',
      feed: 'It takes it out of your hand before you have held it out, and sends back the wrapping, wound up neatly.',
      play: 'You hold one end. It takes the other, and goes. You are both on the roof now. Nobody has let go.',
      talk: 'It finishes your sentences. It gets them wrong, and it likes its own ones better.',
      rest: 'It winds itself up on your coat, tighter and tighter, until only one eye is looking out of the middle.',
      gift: 'It has it undone, measured, and tied round your ankle before you have said who it is from.',
      practise: 'Throw out, wind in, throw out, wind in. The third time it brings back a hat. Nobody here had a hat.',
    },
    refuses: 'It is already somewhere else. A lace is missing from your left shoe, and that is where it went.',
    talk: [
      'It says that you are late. You were not expected anywhere. You start to hurry all the same.',
      'It wants to know what comes at the end of the line. You ask which line. It looks at you as if you were being difficult.',
      'It tells you about the bucket. In this version it landed in it on purpose, from twice as high, and there was applause.',
      'It says that it always looks back once it is in front. It thought you knew. There would be no point in being first otherwise.',
    ],
    emote: { name: 'Got One', text: 'Throws itself out as far as it goes, twangs, and comes back with something that belongs to somebody.' },
    idle: { name: 'Round and Round', text: 'Finds its own tail, follows it round twice, and is pleased to have met it.' },
    greeting: { name: 'Beat You to It', text: 'Is at the door before you, then behind you, then at the door again, and waits to be told that it won.' },
    accessory: { name: 'Lucky Float', text: 'Red and white, on a loop of line. It bobs when somebody is about to say something interesting.' },
    skin: { name: 'Overhead Wire', text: 'Copper from nose to tail, green in the folds, with blue light running along it whenever it is proud.' },
    voice: { name: 'Fast Reel', text: 'A ratchet, clicking up and up, and a zip at the end when it lets go.' },
    errand: {
      title: 'Who Can Keep Up', need: { care: 'play', target: 6 },
      text: 'Everybody stops playing before it does. It has a feeling that this is not how it is meant to go. Play with somebody, six times, right to the end, and let it count.',
      done: 'It has counted to six, and lost count, and started again. In the end it was the one who had to sit down. It has not stopped talking about it. It had never been tired with somebody before.',
    },
    scenes: [
      {
        title: 'Lost Property', lines: [
          tell('There are eleven laces, two bell ropes and a tape measure on your bed. They are in order of length.'),
          say('orla', 'I should like the tape measure back. I shall not ask how it got through the keyhole.'),
          tell('It looks from Orla to you, and back. It pushes the longest one across to you. That one is the best.'),
          tell('Orla says nothing. She takes a ball of string from her coat pocket, lays it at the end of the row, and leaves.'),
        ],
      },
      {
        title: 'Three Short, One Long', lines: [
          tell('There is thunder, a long way out. It is up on the roof already, wound round the rod, and flickering.'),
          tell('Three short ones, then a long one. Out at sea the cloud answers. It does not know what it is saying, only that it is right.'),
          tell('Then it comes down, for the first time ever, in the middle of a game. It winds itself round your wrist, once, not tightly.'),
          tell('Three short, one long. It is so faint that it only tickles. It looks at you, and waits.'),
        ],
      },
    ],
    page: {
      hint: 'The corners of this page have been tied together.',
      text: 'Item one: it is a nuisance. Item two: I have been first at everything all my life, and it has not been good company up there. This animal pushes past me on the stairs every morning. On the top step it turns round, and it waits, and it is delighted, every time, that it is me. I have taken to leaving a little earlier. I should not like a Reelectric to think that I was not coming.',
    },
  },
};
