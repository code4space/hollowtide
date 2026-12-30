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
  snuffox: {
    nature: 'mischievous', food: 'root', gift: 'marble', loves: 'play', dislikes: 'pet', home: 'kiln',
    acts: {
      pet: 'Your hand goes through rather more smoke than you expected. There is a fox in there somewhere, sighing.',
      feed: 'It eats in the dark. You know this, because the moment it began to eat, it was dark.',
      play: 'It puts out the lamp. That is the whole game. You have until ten to find a match, or a fox.',
      talk: 'You tell it what sort of day it was. It wants to hear how it ended, and seems to feel that it could do better.',
      rest: 'It folds the evening down like a blanket, one corner at a time. You do not remember the last corner.',
      gift: 'It tries to put your present out, to be sure. It will not go out. It carries it about for days.',
      practise: 'The target was lit from the left. Then it was not lit. When you find a match, it is lying down, very neatly.',
    },
    refuses: 'Your hand closes on a puff of smoke. The rest of it is over by the door, looking tidy.',
    talk: [
      'You were talking to it. Then you were talking to a curl of smoke.',
      'It told you what your candle smelled of: onions, ink, and somebody who ought to have been in bed.',
      'It leaves you the last inch of the lamp now. On Furnace Row they do not believe you.',
      'It always came to put the light out. Tonight it came early, and sat in it with you.',
    ],
    emote: { name: 'Lights Out', text: 'One small brass click, and a thread of smoke that spells good night.' },
    idle: { name: 'A Good Year', text: 'Takes out a bit of old smoke, sniffs it, and remembers a very nice party.' },
    greeting: { name: 'Out of Thin Smoke', text: 'A curl of smoke comes under the door, looks round, and is a fox.' },
    accessory: { name: 'Lamplighter\'s Hat', text: 'Tall, black and slightly singed. It won it from a lamplighter, who had bet on the lamp.' },
    skin: { name: 'Last Candle', text: 'Wax white, with candle ends for ears and wine red socks, and a flame that somebody forgot to put out.' },
    voice: { name: 'After Hours', text: 'Hushed and close, as if there were somebody asleep upstairs.' },
    errand: {
      title: 'A Professional Visit', need: { visit: 'lanternmire', target: 1 },
      text: 'It has put out more lamps than it can count, and it has heard of a woman who would not let one go out. It would like to see how that is done. Take it to Lanternmire.',
      done: 'Nettie gives it a lamp to hold, and goes in to see about the tea. She is gone for an hour. When she comes back the lamp is still burning, and somebody with very stiff legs is looking the other way.',
    },
    scenes: [
      {
        title: 'Four Pages Left', lines: [
          tell('You are reading to Moth, who is not tired. There are four pages left when the candle goes out.'),
          tell('You light it, and read one line, and it goes out. You do two pages like this, at one match to a line.'),
          say('moth', 'I am still not tired. I have only shut my eyes so that it cannot see me.'),
          tell('By the last page Moth is asleep, and the candle has stopped going out. Somebody is sitting on the end of the bed, waiting to hear if the boat gets home.'),
        ],
      },
      {
        title: 'Nine Minutes', lines: [
          tell('It is the last warm evening of the year. You have both known it all day, and neither of you has said so. The sun is nearly down.'),
          tell('It goes along the wall, as it does every night, and stops in front of the light. You wait for the click.'),
          tell('There is no click. It has sat down with its back to you, and it is holding on to the edge of the sun with everything it has.'),
          tell('It is not made for this, and it cannot do it for long. You get nine more minutes, gold right to the end, and you use all of them.'),
        ],
      },
    ],
    page: {
      hint: 'This page smells of a candle that has only just gone out.',
      text: 'Nobody ever thanks it. You want five more minutes, and there it is, and it is dark. I threw a boot at mine. Then came a winter when I could not stop. I worked until the window went grey, every night, and there was no one left in the house to tell me to go to bed. Snuffox did not tell me either. Click, it said.',
    },
  },
  pufferglass: {
    nature: 'shy', food: 'kelp', gift: 'marble', loves: 'pet', dislikes: 'play', home: 'kiln',
    acts: {
      pet: 'It is warm, and hums a note when you go round the rim with one finger. It leans in, so that you do not stop.',
      feed: 'You can see where it goes. It follows your eyes down, and turns round, blushing.',
      play: 'You throw the ball. It has closed its eyes and is four times its size. The ball rolls to a stop beside it.',
      talk: 'It mists up while it listens. You find that you have been lowering your voice as well.',
      rest: 'You fold a cloth and set it down in the middle. It lets out a breath that it had been keeping since noon.',
      gift: 'It holds it up against the light, then itself beside it, and compares. They have the same green in them.',
      practise: 'It breathes in and stands. You knock, carefully, with one knuckle. It nods: harder. It wants to be sure.',
    },
    refuses: 'It has gone round, tight and slightly orange. It is not angry. It would just like to be put back on the shelf.',
    talk: [
      'It says "mind the step". There is no step. It has said it at that spot every day, and it feels better for it.',
      'It has worked out the safest way through your house, and shows it to you. It goes round the cat with a wide berth.',
      'It admits that it is not afraid of falling. It is afraid of what your face would do.',
      'It asks you to tap it, just once, and listen. It is a clear note, and goes on for a long time. "No crack," it says. "I thought that there might be. I have been so happy."',
    ],
    emote: { name: 'All Puffed Up', text: 'Swells to twice its size, holds it with great dignity, and lets it go in one long squeak.' },
    idle: { name: 'Checking for Draughts', text: 'Floats a little to the left, tests the shelf, and floats back.' },
    greeting: { name: 'Hands First', text: 'Looks to see what you are carrying, waits until you have put it down, and then comes at full speed.' },
    accessory: { name: 'Net and Cork', text: 'The rope net that good floats wear, with a cork on top. It has never felt so safe.' },
    skin: { name: 'Sea Glass', text: 'Frosted pale green, soft at every edge, as if the sea had been turning it over for a hundred years.' },
    voice: { name: 'Finger on the Rim', text: 'One clear ringing note that bends, with a small breath before it.' },
    errand: {
      title: 'Handle Without Care', need: { care: 'pet', target: 6 },
      text: 'Everybody is so careful with it. It would like to see how one touches a thing that cannot break, and whether that looks any different. Pet somebody, six times, and do not hold back.',
      done: 'It watched all six times from behind a cushion. That evening it came and pushed itself under your hand, hard, with a clink. It did not break. It is still telling people.',
    },
    scenes: [
      {
        title: 'The Good Shelf', lines: [
          tell('It has been standing beside your door since it got light. There is something wrong with the shelf. It is too far away.'),
          say('tobin', 'It has been on every sill in the house. I measured them for it. They are all level.'),
          tell('You take the shelf down, and put it up again next to the bed. It goes along it once from end to end.'),
          tell('Then it settles, and gives a small tick, the way glass does when it has finally cooled.'),
        ],
      },
      {
        title: 'Butterfingers', lines: [
          tell('Your foot catches on the mat, and it goes out of your arms. It is a long way to the floor.'),
          tell('It has all the time that it needs to breathe in. It does not breathe in. It looks at you, the whole way down.'),
          tell('It lands, bounces twice, and rolls under the table. Then it is very quiet.'),
          tell('When you crawl in after it, it is sitting there, small and thin and quite clear. You were holding your breath, it says. It thought that one of you ought to let go.'),
        ],
      },
    ],
    page: {
      hint: 'This page is wrapped in tissue paper.',
      text: 'People ask me how I can work with glass, with hands like mine. I used to say: carefully. Now I have a Pufferglass, and I say something else. It rides on my shoulder where the hammers are. It has seen everything I ever dropped. The careful ones never made anything, they only held on. You have to hold a thing as though it could break and love it as though it could not.',
    },
  },
};
