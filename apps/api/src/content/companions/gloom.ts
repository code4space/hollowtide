import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const GLOOM: Record<string, Companion> = {
  mopewing: {
    nature: 'shy', food: 'nut', gift: 'marble', loves: 'pet', dislikes: 'play', home: 'lanternmire',
    acts: {
      pet: 'It says that it does not need this. It says so very quietly, and leans, so that you will not stop.',
      feed: 'It eats slowly, with a small sigh for every bite. By the end there are more sighs than bites.',
      play: 'It plays one round, loses it on purpose, and has the whole evening to think about that.',
      talk: 'It shows you a cup with no handle. You say it is a good cup. It has waited years for somebody to say so.',
      rest: 'You both sit and look at the lamp. Nobody has to say anything. For once, nobody sighs.',
      gift: 'It turns the present over, looking for the crack. There is no crack. It will have to sit down.',
      practise: 'It goes up to the target as if it were bringing bad news. The target takes it very hard.',
    },
    refuses: 'It sighs, and moves along by exactly one place. It is fine. Really.',
    talk: [
      'It says that it is fine. You had not asked.',
      'It says that it is fine, and waits to see if you believe it. You do not. It seems relieved.',
      'It has had a bad day, and it has brought it to you, carefully, like a cup that is too full.',
      'It says that it is fine. Then you both stop and look at each other. It is. It had not noticed when that happened.',
    ],
    emote: { name: 'It Is Fine', text: 'One long sigh, both wings down, and a quick look to see if you heard.' },
    idle: { name: 'Small Sorrows', text: 'Takes out something broken, looks at it, feels slightly better, and puts it away.' },
    greeting: { name: 'Oh, It Is You', text: 'Looks up, very nearly smiles, and covers it with a cough.' },
    accessory: { name: 'Long Grey Scarf', text: 'Nettie began it on a quiet night, and nobody told her to stop. It goes round four times.' },
    skin: { name: 'Warm Toast', text: 'Golden brown and butter yellow, with wing edges that look slightly burnt.' },
    voice: { name: 'Hopeful Sigh', text: 'Still a sigh, but it goes up at the end, like a question with a nice answer.' },
    errand: {
      title: 'Four Small Sorrows', need: { care: 'talk', target: 4 },
      text: 'It has four sad things to show you, and wants to do them properly, one at a time. Talk with it 4 times.',
      done: 'A snapped wick. A cup with no handle. A ticket for a boat that has sailed. On the last evening it arrives with nothing. It has looked everywhere, and it is rather put out.',
    },
    scenes: [
      {
        title: 'Better Than Nine', lines: [
          tell('It is asleep, and it has begun to shake a little. You lean in, worried.'),
          tell('It is laughing. The sound is tiny, like a teaspoon that has thought of something.'),
          say('nettie', 'That makes eleven, love. In all my years it never got past nine. What have you been telling it?'),
          tell('It opens one eye and asks what everybody is looking at. Then it sighs until supper, to be on the safe side.'),
        ],
      },
      {
        title: 'The Last Post', lines: [
          tell('It gets up in the dark, as always, and goes from post to post. There are no lamps on them. It puts out nothing, very gently, at every one.'),
          tell('This morning there is a candle on the last post. You have been sitting beside it for an hour, keeping the wind off.'),
          tell('It looks at the little flame until the sky turns pink. Then it puts it out, so softly that the smoke goes straight up.'),
          tell('It knew about the lamps, of course. It has always known. It only thought that the posts should not have to wake up alone.'),
        ],
      },
    ],
    page: {
      hint: 'This page has been folded very small, as if it did not want to be a bother.',
      text: 'They will tell you that it is sad. I thought so too, and I spent a month trying to cheer it up. It was very patient with me. Then one evening I was the sad one, and it moved over. It did not try anything. It just knew where everything was. There was a place beside it, already warm, and I think there always had been.',
    },
  },
  lurelet: {
    nature: 'curious', food: 'root', gift: 'ribbon', loves: 'play', dislikes: 'rest', home: 'lanternmire',
    acts: {
      pet: 'It is so pleased that it closes its teeth on your sleeve, and then cannot remember how to open them.',
      feed: 'It takes a bite, pulls a dreadful face, takes another, and wants to know what you call that.',
      play: 'It has hidden. You can see it perfectly well. It is glowing, and it is asking you if you are close.',
      talk: 'It asks what is in your pocket, and in the other pocket, and whether you would like to see a drain.',
      rest: 'It stays up to check that the dark is still only the dark. You get a report every few minutes.',
      gift: 'It has to know who made it, and what it is for, and if it bites. Then it bites it, to be fair.',
      practise: 'It lights up, looks harmless, and waits. The target walks into it. Nobody can explain this.',
    },
    refuses: 'It turns its light up as far as it goes. It is not tired. It has never been tired in its life.',
    talk: [
      'It hangs just out of reach and glows at you hopefully. There are a great many teeth behind the glow.',
      'It asks if you are staying. It asks how long that is, in suppers.',
      'It showed you its best thing. It is half a door. It was keeping it in case somebody came.',
      'Tonight it let its light go out while you were there. It says that the dark is smaller with two.',
    ],
    emote: { name: 'Come and See', text: 'Flashes twice, sets off, and looks back to check that you are following.' },
    idle: { name: 'Testing the Light', text: 'Turns it up, turns it down, and gets a small fright from its own shadow.' },
    greeting: { name: 'A Visitor, Finally', text: 'Comes at you far too fast, all teeth and joy, and stops just in time.' },
    accessory: { name: 'Paper Party Hat', text: 'A striped cone with a wool bobble on the point. It has been ready for guests for some time.' },
    skin: { name: 'Lantern Feast', text: 'Red and gold, with round paper lanterns in place of the usual light.' },
    voice: { name: 'Hosting Voice', text: 'Bright and breathless, like somebody who opens the door before you have knocked.' },
    errand: {
      title: 'Guests Who Stay', need: { memory: 'long', target: 5 },
      text: 'Everybody always leaves so early. It wants company for a whole evening, for once. Win 5 battles that reach round 8.',
      done: 'Nobody has ever stayed so late. It is worn out from hosting, and has bitten everyone at least once. It asks if they will come again. You cannot speak for them, you say, but you will.',
    },
    scenes: [
      {
        title: 'The Grand Tour', lines: [
          tell('It has something to show Juno. It goes ahead with the light on, and looks back at every second step. It is a puddle.'),
          say('juno', 'I have already charted this puddle. I am only here to be polite.'),
          tell('It shows Juno another puddle. Behind that one there is a third. Juno gets out a pencil.'),
          tell('The chart now has nine new puddles on it, all with names, and a note in the margin: guide recommended, wear gloves.'),
        ],
      },
      {
        title: 'No Edges', lines: [
          tell('The wind takes the candle, and it is dark, the thick sort, with no edges.'),
          tell('Next to you there is a sound of teeth chattering. It is a lot of teeth.'),
          tell('You say that you are here. You say it again a little later, and then again, and each time the chattering is slower.'),
          tell('When you find the matches, it is pressed against your side with its eyes shut. It could have lit its own light. It says it did not think of it. It was listening.'),
        ],
      },
    ],
    page: {
      hint: 'Hold this page up to a lamp. No, closer.',
      text: 'Everybody on the mire learns the rule. If there is one light too many, do not follow it. It is a good rule, and it has saved a great many boats. But think of it from the other side. You hang there all night, as bright as you can be, and everyone who sees you has been taught to turn round. So I went. It bit me. We had a lovely evening.',
    },
  },
  hollowulf: {
    nature: 'protective', food: 'nut', gift: 'whistle', loves: 'feed', dislikes: 'play', home: 'drybell',
    acts: {
      pet: 'You knock on its side, twice, to be polite. After a moment something in there knocks back.',
      feed: 'It does not eat. It likes that you asked. It carries the snack round the camp and shows everybody.',
      play: 'It plays tag until everyone has been caught, lined up and counted. Then the game is over.',
      talk: 'It listens with the light in its ribs turned low, as you would lower a lamp near a sleeping child.',
      rest: 'It goes round everyone once, nose to each, counting. You come last. Then you are counted again.',
      gift: 'It takes the present down to the tide line, shows it to the place where the sea was, and brings it back.',
      practise: 'It goes for the ankle, and looks round to see why nobody else is going for the ankle.',
    },
    refuses: 'It has seen the stick. It may have known that stick. It would like you to put the stick down.',
    talk: [
      'It counts everybody on the beach. You are not in the number yet.',
      'You are in the number now. You come right at the end, after the bucket.',
      'When you are late, the number is wrong. It stands at the gate until the number is right.',
      'It does not count you with the others any more. It starts from you.',
    ],
    emote: { name: 'Three Slow Knocks', text: 'Raps on the ground, and waits to be let in, although there is no door.' },
    idle: { name: 'Head Count', text: 'Nods at each of you in turn, frowns, and starts again from the left.' },
    greeting: { name: 'All Here Now', text: 'Trots up, counts you, and lets out a long breath with some sand in it.' },
    accessory: { name: 'Cork Float Collar', text: 'Net floats on a thick cord. If it ever has to come in after you, there is something to hold.' },
    skin: { name: 'Launch Day', text: 'Honey varnish and white paint, with a blue stripe at the waterline and brass at every joint.' },
    voice: { name: 'Nearly Home', text: 'The same howl, but it sounds like a boat coming round the last headland.' },
    errand: {
      title: 'The Front of the Boat', need: { visit: 'stillwater', target: 1 },
      text: 'One part of its boat never came ashore, and some nights it can smell where it went. Take it to the Standing Sea.',
      done: 'There it is, the whole front of her, on the back of somebody who has covered up a lantern and is looking at the ground. It shows its teeth for a long time. Then it walks up to the planks, and knocks.',
    },
    scenes: [
      {
        title: 'Eight', lines: [
          tell('It counts everybody on to the ferry, stops, and counts again. Then it lies down across the gangway.'),
          say('perrin', 'Seven. I sold seven tickets, and there are seven people. What does it want from me?'),
          tell('Some time goes by. The lid of a melon crate lifts, and Moth climbs out, covered in straw.'),
          tell('It gets up at once and lets the boat go. It does not make a point of it. It does look at Perrin.'),
        ],
      },
      {
        title: 'Called', lines: [
          tell('The fog comes down on the long beach, and you lose it. You have never had to call it before. It was always there first.'),
          tell('So you stand where the edge of the water used to be, and shout its name, and feel foolish, and then stop feeling foolish.'),
          tell('Far off, something knocks. Then it comes up the sand, all legs and old timber, faster than you have ever seen it go.'),
          tell('It had only been behind a rock. It wanted to know if you would.'),
        ],
      },
    ],
    page: {
      hint: 'Something is knocking on the other side of this page.',
      text: 'The sea is not unkind, but it has no hands, and it knows very few words. Somebody stood here and asked it for a person. It looked everywhere. All it had was a boat, in pieces, and one winter to think. I believe it did the best it could. I could not bring him, it said. Here is something that will never let you walk home alone.',
    },
  },
};
