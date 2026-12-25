import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const FROST: Record<string, Companion> = {
  erminkle: {
    nature: 'mischievous', food: 'nut', gift: 'whistle', loves: 'feed', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'It thanks your hand, and then your other hand, so that there is no bad feeling. A button is gone.',
      feed: 'It says that it could not possibly. It could. It has also eaten the part you were saving.',
      play: 'It lets you win, and bows to you, and by the end of the bow it is wearing your scarf.',
      talk: 'It asks after your health, and your roof, and where exactly you keep the biscuits these days.',
      rest: 'It wishes the lamp good night, and the chair, and you. At four o\'clock you hear the biscuit tin.',
      gift: 'It writes you a thank-you note on the spot. It is a lovely note. It is your paper, and your pen.',
      practise: 'It begs the target\'s pardon, hits it once, and helps it to a seat.',
    },
    refuses: 'It could not hit anybody it has been introduced to. It has just been introduced to everybody.',
    talk: [
      'It says good morning. It says it very well, from the far side of the room, next to your coat.',
      'It said good morning to you today before it said it to the stove. The stove has noticed.',
      'It gave you back a button. Neither of you said anything. You both looked at the ceiling.',
      'It has begun to put things into your pockets. Today there was a biscuit in there, with one very small bite gone.',
    ],
    emote: { name: 'Bow to the Chair', text: 'Bows to you, to the chair, and to whoever is behind the chair.' },
    idle: { name: 'Button Inspection', text: 'Takes out a button, breathes on it, polishes it, and sees you looking.' },
    greeting: { name: 'How Do You Do', text: 'Greets your hat, your bag, each of your boots, and then you.' },
    accessory: { name: 'Visiting Hat', text: 'A very small silk top hat, for lifting at people. So far, mostly at the stove.' },
    skin: { name: 'Summer Coat', text: 'Chestnut brown and cream, with a collar of green sea glass where the ice was.' },
    voice: { name: 'Teaspoon on China', text: 'Two clear taps, as if it were about to make a speech.' },
    errand: {
      title: 'A Small Matter of a Spoon', need: { visit: 'lanternmire', target: 1 },
      text: 'It has something in its bag that belongs to Nettie, and it has not slept well since. Go back to Lanternmire with it, so that it can put things right.',
      done: 'It sees to the matter while Nettie looks out of the window. Afterwards she counts her spoons. They have all been polished, and there are two more than she has ever owned. The biscuits, on the other hand, are gone.',
    },
    scenes: [
      {
        title: 'A Suitable Occasion', lines: [
          tell('It has come by a whistle. It does not say how. It is keeping it, it tells you, for a suitable occasion.'),
          tell('At four in the morning there is a suitable occasion. Everybody runs out into the yard in their socks.'),
          tell('It is snowing, without a sound, on everything. It is the first snow of the year, and you would all have slept through it.'),
          say('perrin', 'I came out here to be very angry. Give me a minute. I will get back to it.'),
          tell('It says good morning to the snow, and puts the whistle away.'),
        ],
      },
      {
        title: 'Everything That Was Missing', lines: [
          tell('You find the box behind the stove. It is all in there, and every piece has a label.'),
          tell('A button, from the day you laughed. Some string, from the day it rained. One glove, the left, from the week you were away.'),
          tell('It asks, very politely, whether you would like any of it back.'),
          tell('You take the other glove out of your pocket, and put it in the box, and it writes a label.'),
        ],
      },
    ],
    page: {
      hint: 'The page that was here has been taken. There is a note.',
      text: 'Dear reader, I am so sorry about your page. It was a very good one. It said that I take things because I am a thief, and that is nearly right. I take one small thing from everybody I should like to see again. People do come back for their things. I have never found another way of asking. With many thanks, and please do call about the page.',
    },
  },
  yaklet: {
    nature: 'affectionate', food: 'root', gift: 'posy', loves: 'pet', dislikes: 'play', home: 'vane',
    acts: {
      pet: 'You brush it for an hour. So far you have found two spoons, a glove, and which end is the front.',
      feed: 'It eats that, and the bag it came in, and as much of your sleeve as you will let it have.',
      play: 'You hide. It stands where you left it, and moos. You come out again at once, and nobody is cross.',
      talk: 'It listens with its whole weight. You finish the story some way to the left of where you began it.',
      rest: 'It lies down on your cold side. You did not know that you had one until it was gone.',
      gift: 'It smells the present, thanks you for the present, and has eaten half of it before you can explain.',
      practise: 'You ask it to hold its ground. It holds that, and yours, and the ground of the person behind you.',
    },
    refuses: 'It stops, and moos once, and waits for you to be back where you were.',
    talk: [
      'It leans on you. It thinks that you are a post. It is a good firm lean.',
      'It has worked out that you are not a post. It is a little embarrassed, and goes on leaning.',
      'It told you the story about the white road. When it got to the stars, it leaned harder.',
      'It lifted its fringe today and looked at you, properly, for a long time. Then it let it down again. That was all it needed.',
    ],
    emote: { name: 'General Lean', text: 'Leans to one side until there is something there.' },
    idle: { name: 'Something Fell Out', text: 'Shakes itself. Something lands on the floor, and it says sorry to it.' },
    greeting: { name: 'Third Try', text: 'Leans on the gate, then on the wall, and then finds you.' },
    accessory: { name: 'One Red Mitten', text: 'Knitted, and worn as a hat. There were two. The other one was delicious.' },
    skin: { name: 'The Best Carpet', text: 'Deep red and mustard wool in a carpet pattern, with tassels all along the hem.' },
    voice: { name: 'Barrel Moo', text: 'Low and round, like somebody in a barrel who is pleased to see you.' },
    errand: {
      title: 'Everybody First', need: { memory: 'healed', target: 600 },
      text: 'There is a warm place in the middle, and it has never once stood there. It will not go in until everybody else is all right. Give back 600 HP together.',
      done: 'It goes round and checks. Everybody is warm. Then it looks for its own place, on the outside, and you are standing in it. So it comes in. It is asleep within a minute.',
    },
    scenes: [
      {
        title: 'Something to Moo Back', lines: [
          tell('Nobody can find it. Somebody saw it go out into the snow an hour ago, following a coat.'),
          tell('You stand on the hill and moo. You feel very foolish. You do it again, louder.'),
          tell('From a long way off something moos back. Then, from the ferry, so does something else.'),
          say('perrin', 'Do not look at me like that. It works.'),
        ],
      },
      {
        title: 'The Broken Window', lines: [
          tell('You have a fever, and the window will not shut. It has gone and stood where the wind comes in.'),
          tell('The snow comes down all night on the other side of it. You can hear it breathing, as slow as somebody sweeping a floor.'),
          tell('In the morning you ask whether it was very cold. It has to think. It had not looked.'),
          tell('It had been facing the wrong way all night, it says. It had been facing you.'),
        ],
      },
    ],
    page: {
      hint: 'There is hay between these pages, and one very long hair.',
      text: 'On the cold road the old ones never said good night. They said, "Who is outside?", and out of the dark somebody always answered. I was small. I thought that it was a question about the weather. I had grey hair before I understood it, and before I understood that it was not always a person who answered.',
    },
  },
  borealynx: {
    nature: 'sleepy', food: 'mint', gift: 'pebble', loves: 'play', dislikes: 'pet', home: 'vane',
    acts: {
      pet: 'It permits one stroke, from here to here. That was not here. You have been told.',
      feed: 'It eats the best part and leaves you the rest. It feels that this was handsome of it.',
      play: 'It is not playing. The string was moving, and somebody had to do something about it.',
      talk: 'It is not listening. One ear is, and it has not noticed what the ear is doing.',
      rest: 'It lies down on you. This is not affection. You are simply where the middle of the bed is.',
      gift: 'It lies down on the present without looking at it. It will know at once if you try to move it.',
      practise: 'It does it once, perfectly, and lies down. It does not see what there would be to practise.',
    },
    refuses: 'It looks at your hand until you take it back.',
    talk: [
      'It looked through you, at the wall. It seemed to prefer the wall.',
      'It is lying with its back to you. People say that this is a compliment. It has not confirmed that.',
      'It has chosen one of your coats for itself. It is the one that you are wearing.',
      'It was on the roof when you came home, lit up green from end to end. It says that it was only weather.',
    ],
    emote: { name: 'Half a Blink', text: 'Closes one eye at you. Among its kind this is a long speech.' },
    idle: { name: 'Something Behind You', text: 'Stops washing, stares past your shoulder, and does not explain.' },
    greeting: { name: 'By One Hand', text: 'Moves over by the width of one hand, and looks the other way.' },
    accessory: { name: 'Silk Sleep Mask', text: 'Dark blue, worn pushed up on the brow. It means that you may speak, briefly.' },
    skin: { name: 'Red Winter', text: 'Charcoal fur under red and gold light, with ear tips that burn like candles.' },
    voice: { name: 'Winter Wire', text: 'Thin and bright, like frost on a wire, and then a yawn.' },
    errand: {
      title: 'Not a Request', need: { memory: 'knockouts', target: 12 },
      text: 'It does not want anything. It only remarks that it would sleep a good deal better if the two of you had knocked out 12 more foes.',
      done: 'It sleeps for two days, on your good coat. You go out without the coat. When you come back, frozen, it has moved over, and one of the sleeves is warm.',
    },
    scenes: [
      {
        title: 'Furniture', lines: [
          tell('You sit down in your chair. It looks at you. You get up, and it takes the chair.'),
          tell('You sit down on the stool. It looks at you. It takes the stool.'),
          tell('By nine o\'clock you are on the floor. It gets down, walks round you once, and falls asleep on your feet.'),
          say('isolde', 'So you are the cushion. I had wondered who it would be.'),
        ],
      },
      {
        title: 'Fast Asleep', lines: [
          tell('It is three in the morning, and you have had the bad dream again. There is a green light moving on the ceiling.'),
          tell('It is fast asleep. It must be, because it would never do this if it were awake.'),
          tell('The light goes on, slowly, green and then pink, until you cannot remember what the dream was about.'),
          tell('Now and then it snores, to be convincing.'),
        ],
      },
    ],
    page: {
      hint: 'Something has been lying on this page. It is still warm.',
      text: 'I kept a list of everything that it ever did for me. It is a short list, because it never did anything. It happened to be lying across the door on the night of the storm. It happened to be on the path on the morning I was lost. In thirty years I have not once caught it being kind, and it has not once been anywhere else.',
    },
  },
  floeling: {
    nature: 'protective', food: 'mint', gift: 'pebble', loves: 'rest', dislikes: 'play', home: 'stillwater',
    acts: {
      pet: 'It allows this, with its chest out. You have both feet on the ice, so for the moment you are family.',
      feed: 'It counts the passengers, finds that there are two of you, and cuts the snack exactly in half.',
      play: 'You may slide, once, sitting down, and holding on to it. That was quite wild enough for one day.',
      talk: 'It asks if you are cold. You say no. It asks again a bit later, in case you were being polite.',
      rest: 'You lie side by side on the ice and look up. It points out which of the stars can be relied on.',
      gift: 'It puts your present in the middle of the ice, where the best guests stand, and walks round it all evening.',
      practise: 'It plants its feet. The target runs into it, slides all the way back, and is told to walk next time.',
    },
    refuses: 'There is no running on the ice. It once knew somebody who ran, and now he is a story.',
    talk: [
      'It stands in front of its ice and looks at your boots. It has not said no. It is only looking at your boots.',
      'You may put one foot on. It has scratched a little line, to show how far.',
      'It asked you to mind the ice for a minute. It was gone for nearly two, and it never once looked back.',
      'It has always said "my ice". Today there was a guest, and it said "ours", and looked straight ahead.',
    ],
    emote: { name: 'Both Feet, Please', text: 'Moves up, sweeps a space, and holds out a flipper.' },
    idle: { name: 'Checking the Edges', text: 'Walks all the way round the ice, and pats the corner that worries it.' },
    greeting: { name: 'Kept Your Place', text: 'Stands next to an empty bit of ice, and glares at a gull that had ideas.' },
    accessory: { name: 'Bobble Hat', text: 'Blue and white wool. You may pat the bobble, if you are on the ice, and have asked.' },
    skin: { name: 'Warm Current', text: 'Coral and turquoise with a soft gold front, like water that has come up from the south.' },
    voice: { name: 'Lake at Night', text: 'A low knock, and a long note after it, from somewhere under the ice.' },
    errand: {
      title: 'One Piece of Road', need: { visit: 'vane', target: 1 },
      text: 'It has heard that there are travellers at the Frost Shelf, all packed, and no ice for them to walk on. It has some ice. Take it to the Vane Stacks, so that it can offer.',
      done: 'It pushes its ice up against the shelf, and stands back. The road is one step long now. The smallest traveller walks out to the end of it, bows, comes back, and says that it is the best step they have ever had.',
    },
    scenes: [
      {
        title: 'The Competition', lines: [
          tell('It is on the quay with its ice, letting people on, one at a time. Perrin has come over to have a look at the competition.'),
          say('perrin', 'No charge? None at all? You will ruin us both.'),
          tell('It walks round Perrin. It looks at the boots, and thinks. Then it sweeps a space at the front, where the view is.'),
          tell('It pushes Perrin to the end of the quay and back. Perrin has carried everybody on these islands, and is not sure where to look.'),
          tell('Afterwards there is a coin on the ice. It gives it back. In the morning the coin is there again.'),
        ],
      },
      {
        title: 'Room for One', lines: [
          tell('It is the first warm night, and there is a crack in the ice, right across. It has seen it. It does not say anything.'),
          tell('There is room for one now. It does the sum again, and then it steps off, and holds the edge steady, and looks at you.'),
          tell('You do not get on. You sit down next to it on the wet stones, and the ice goes off by itself, turning a little, getting small.'),
          tell('It looks at your boots, as it does. Then it moves over, until it is sitting on half of your coat.'),
          tell('In the morning there is frost all round you, in a neat white ring. It is just big enough for two.'),
        ],
      },
    ],
    page: {
      hint: 'Somebody has swept a space for you on this page.',
      text: 'I laughed at it for minding one piece of ice, with all that sand to stand on. Then I had a winter with nowhere to go. I stood about in the dark, and did not ask, because I have never been able to. Floeling looked at my boots, and moved up. I have had several houses since then. I have not been so properly let into any of them.',
    },
  },
};
