import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const EMBER: Record<string, Companion> = {
  cinderkid: {
    nature: 'playful', food: 'mint', gift: 'posy', loves: 'gift', dislikes: 'rest', home: 'kiln',
    acts: {
      pet: 'It pushes back. This is now a contest, and you are slowly losing it to a warm forehead.',
      feed: 'It eats, steams at both ears, and looks round for whoever did that.',
      play: 'You built a wall of crates. It was a very good wall. It would like you to build another.',
      talk: 'It tilts its head at every word, as if one of them might turn out to be a door.',
      rest: 'It lies down. It gets up. It lies down again, in a place that looks faster.',
      gift: 'It carries the present off, very carefully, and comes back with a burnt stick. Now you are even.',
      practise: 'It misses the target and hits the wall behind it. It seems to feel that the wall was the point.',
    },
    refuses: 'Lie down? It looks at the floor, and then at the door. The door is far more interesting.',
    talk: [
      'It looks at you the way it looks at a shut gate.',
      'It knocked on your boot, twice. Nobody was cross, so it did it again.',
      'It left a burnt stick on your bed. It had not broken anything. It just thought that you would like one.',
      'It used to lower its head when it saw you coming. Now it lifts it.',
    ],
    emote: { name: 'Best Stick', text: 'Lays a burnt stick at your feet, and steps back to admire it.' },
    idle: { name: 'Anybody In', text: 'Knocks on the nearest thing with its head, and waits for an answer.' },
    greeting: { name: 'Through the Door', text: 'Arrives head first, whether or not the door was open.' },
    accessory: { name: 'Smoked Goggles', text: 'Tobin\'s old pair, worn pushed up on the brow, where they protect nothing.' },
    skin: { name: 'Glass Rose', text: 'Smoky pink and clear gold, with a ruff of glass petals round the neck.' },
    voice: { name: 'Down the Flue', text: 'The same call, from the bottom of a chimney, with a little soot in it.' },
    errand: {
      title: 'One Door, Politely', need: { memory: 'guards', target: 8 },
      text: 'It has been thinking about doors, and it wants to try something new. First it has to get the old way out of its system: break 8 Guards.',
      done: 'At the glassworks it walks up to the new door, touches it once with its forehead, and waits. Somebody opens it. It had no idea that they did that.',
    },
    scenes: [
      {
        title: 'The Jar', lines: [
          tell('You cannot get the lid off a jar. You say so out loud, which is a mistake.'),
          tell('There is a noise. There is plum jam on the ceiling, on the lamp, and on everyone.'),
          say('perrin', 'In fairness, it is open.'),
          tell('It goes out, and is away for some time. It comes back with a stick for you, a stick for Perrin, and a small one for the jar.'),
        ],
      },
      {
        title: 'At a Walk', lines: [
          tell('It has walked all day. Not run. There is something in its mouth, and nobody is allowed to see.'),
          tell('In the evening it puts it down in front of you. It is a flower, with every petal on, and only a little toasted down one side.'),
          tell('It watches your face. It is holding its breath, so that the flower stays a flower.'),
          say('tobin', 'That is how you carry glass. Nobody taught it that. I would have remembered.'),
        ],
      },
    ],
    page: {
      hint: 'A burnt stick has been pressed between these pages, like a flower.',
      text: 'I kept the sticks in a box by the door, one for each thing it broke. I took them for apologies. Then for a whole month nothing was broken, and the sticks kept coming. I had it the wrong way round. It was never saying sorry. It had gone all over the island, looking for the best thing it knew of, and this was what it found.',
    },
  },
  kettlewren: {
    nature: 'affectionate', food: 'kelp', gift: 'marble', loves: 'rest', dislikes: 'gift', home: 'stillwater',
    acts: {
      pet: 'It is warm all the way round. It allows a minute of this, and then checks whether you have eaten.',
      feed: 'It dips the snack in its own tea, and looks at you until you do the same with yours.',
      play: 'It joins in, keeps the time, and blows the whistle at four minutes. Everybody has to drink something.',
      talk: 'You tell it about your day. It simmers in all the right places, and tops up your cup.',
      rest: 'You sat down. You sat down without being told. It is so pleased that it boils over.',
      gift: 'You should not have, says every feather. Then it drops the present in with the tea, to keep it warm.',
      practise: 'It whistles, and you have hit the target before you meant to. Again, it feels, but after a biscuit.',
    },
    refuses: 'It pushes the present back across the table. You need it more. Have you seen yourself?',
    talk: [
      'It looks at you as if you were ten minutes late. You had not arranged to meet.',
      'It poured you a cup, and put it down slightly nearer than last time.',
      'It has stopped asking whether you ate. It counts the plates.',
      'It lets itself go cold beside you. It has never done that where anybody could see.',
    ],
    emote: { name: 'Sit Down, You', text: 'Points a wing at the nearest chair until somebody is in it.' },
    idle: { name: 'Button Rattle', text: 'Something small rolls round inside it, and it looks the other way.' },
    greeting: { name: 'You Are Late', text: 'Whistles once, looks you up and down, and pours.' },
    accessory: { name: 'Striped Tea Cosy', text: 'Red and cream wool with a bobble on top, worn strictly as a hat.' },
    skin: { name: 'Best China', text: 'White porcelain painted in blue, with gold seams where it was once mended.' },
    voice: { name: 'Second Boil', text: 'Rounder and lower, with a wobble just before the whistle.' },
    errand: {
      title: 'A Clean Cup', need: { visit: 'stillwater', target: 1 },
      text: 'Somebody out there keeps letting his kettle boil dry. Take it to the Standing Sea, once. It has packed a clean cup, and a second one in case he argues.',
      done: 'He says that he is far too busy for tea. It does not move. In the end he sits, and it pours, and nobody speaks until the pot is empty. For once it does not come home cross.',
    },
    scenes: [
      {
        title: 'I Am Fine', lines: [
          tell('You said that you were fine. It heard you from the far end of the pier.'),
          tell('Now there is toast. There is an egg. There is a small dish of something, and you are not told what.'),
          say('odd', 'Eat the something. I asked about it once, and was given a second helping.'),
          tell('It watches every mouthful go down, like somebody counting boats back into harbour.'),
        ],
      },
      {
        title: 'One More Cup', lines: [
          tell('Everybody has been poured for. It is late, and it is going round the table once more, in case.'),
          tell('You fill a cup yourself, and put it down in front of it. It looks behind it, to see who that is for.'),
          tell('It does not seem to know how you sit at a table. You show it.'),
          tell('The tea is much too weak. It drinks every drop, and does not say one word.'),
        ],
      },
    ],
    page: {
      hint: 'There is a ring on this page, from the bottom of a cup.',
      text: 'It never fills a cup to the brim. It lets you think that this is about spilling. But I have sat there for years now, and I have watched it pour. A full cup you can finish, and say thank you, and go. A cup that is not quite full will want topping up. So you have to stay in your chair a little longer, and so does it.',
    },
  },
  kilnadillo: {
    nature: 'sleepy', food: 'plum', gift: 'pebble', loves: 'practise', dislikes: 'play', home: 'kiln',
    acts: {
      pet: 'You find the one brick that likes being scratched. The whole heap leans over, still asleep.',
      feed: 'It puts the snack on its back to bake. An hour later there is a better snack, and you get half.',
      play: 'You roll it the ball. After a while the ball rolls back, warm. That was a long game, for it.',
      talk: 'You talk. It breathes. Every so often a brick settles, and you decide to take that as a yes.',
      rest: 'There is a flat place along its warm side, exactly your length. You have not asked how it knew.',
      gift: 'It tucks the present in between two bricks, where there has always been a bit of a draught.',
      practise: 'You hit it until your arms give out. It has gone a lovely colour, and offers you the left side.',
    },
    refuses: 'It has rolled up. From inside there comes a long, warm breath, and it means no.',
    talk: [
      'You are talking to a pile of bricks. The pile of bricks has not made up its mind about you.',
      'It opened one eye. People have worked at the kilns for years and not had that.',
      'It slept across the kiln door all its life. This week it slept across yours.',
      'It was awake when you came in. It had been waiting up. It, of all creatures.',
    ],
    emote: { name: 'Closed for Business', text: 'Rolls up tight, and lets out one round puff of smoke.' },
    idle: { name: 'Bread Check', text: 'Opens one eye, sees that nothing on its back is burning, and shuts it again.' },
    greeting: { name: 'Warmer on Your Side', text: 'Does not wake up, but the bricks nearest to you begin to glow.' },
    accessory: { name: 'Baker\'s Cap', text: 'White, soft and floury, and there is usually a bread roll under it.' },
    skin: { name: 'Garden Wall', text: 'Moss green over old grey brick, with daisies growing all round the chimney.' },
    voice: { name: 'Warm Brick', text: 'Very low, very slow, and mostly breath.' },
    errand: {
      title: 'A Brick of Its Own', need: { memory: 'heats', target: 6 },
      text: 'There is a gap in the Annealing House that only it can stop. It wants to bake a brick, and leave that there instead. Win 6 battles in Kiln Heat, so that it bakes right through.',
      done: 'It is a terrible brick. It is lopsided, and there is a footprint in it. It fits the gap exactly. So the wall is a wall now, and somebody is free to sleep wherever you do.',
    },
    scenes: [
      {
        title: 'Under the Door', lines: [
          tell('There is a draught under your door. You are too tired to get up, so you say something rude to it and pull the blanket over your head.'),
          tell('Out in the passage something very heavy begins to move. It takes a quarter of an hour, with two rests.'),
          tell('The draught stops. The floor grows warm. Through the wood you can hear it snoring, rather proudly.'),
        ],
      },
      {
        title: 'Both Eyes', lines: [
          tell('It is the bad kind of thunder. One by one they all turn up in the same warm room: Moth, half of the crew, somebody\'s cat.'),
          tell('It is lying across the door with both eyes open. You had never known what colour they were.'),
          say('moth', 'It is not asleep. I checked. Do not let it see that we noticed.'),
          tell('Towards dawn the storm gives up. It counts everybody, slowly, and then it looks at you. You nod. Only then does it shut its eyes, and leave the door to you.'),
        ],
      },
    ],
    page: {
      hint: 'The paper is warm here. It was warm the last time, too.',
      text: 'You fire a brick once, Tobin told me, and then it is a brick. I asked what it was before that. "Soft," he said. "Same as anyone." So there was a day when it was soft, and there was a fire, and nobody lay across the door for it. I think about that on windy nights. Then I take my blanket, and go and lie down on the other side of its door.',
    },
  },
};
