import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const GALE: Record<string, Companion> = {
  kitelet: {
    nature: 'playful', food: 'nut', gift: 'pebble', loves: 'talk', dislikes: 'gift', home: 'vane',
    acts: {
      pet: 'It holds still for this. You can feel it counting. At nine it is gone, and at ten it is back.',
      feed: 'You throw the snack up. It catches it, turns over twice, and comes down to hear what you thought.',
      play: 'It races your shadow to the wall and back. Your shadow had a head start, and still lost.',
      talk: 'You say that it is fast. It goes once round the whole sky, so as to hear you say it again.',
      rest: 'You lie down in the grass. It hangs above you to keep the sun off, and checks now and then that you are impressed.',
      gift: 'It is heavier with this, and slower, and it has never looked so pleased about anything.',
      practise: 'It hits the target from the left, and then from the right, before the target has turned round.',
    },
    refuses: 'Presents weigh something. It looks at yours, and it looks at the sky, and it is already up there.',
    talk: [
      'It is a long way up. It waved at you, unless that was the wind.',
      'It flew past your head eleven times. It would like you to know that it was not showing off.',
      'It found some string, and put one end in your hand. You did not pull. It seemed to be checking.',
      'It goes as high as it ever did. But it looks down first, to see that you are holding on.',
    ],
    emote: { name: 'Look, a Loop', text: 'One loop, and then a pause, which is for the applause.' },
    idle: { name: 'Tug on Nothing', text: 'Pulls at a string that is not there, and waits to be pulled back.' },
    greeting: { name: 'Caught Again', text: 'Drops out of the sky, and acts as if you had reeled it in.' },
    accessory: { name: 'Leather Flying Cap', text: 'It has two flaps and a strap, and you are supposed to say that it looks fast.' },
    skin: { name: 'Festival Paper', text: 'Scarlet and cream with gold edges, and a tail of folded paper bows.' },
    voice: { name: 'Past Both Ears', text: 'Every call goes by twice, once on each side.' },
    errand: {
      title: 'The Bay That Is Not There', need: { visit: 'drybell', target: 1 },
      text: 'On every chart that Juno draws there is one small round bay that nobody has ever found. It says that it can explain. Take it to Drybell Cay, once.',
      done: 'Over an empty bit of beach it does one small, perfect loop. That is all there is. It was just here when somebody looked up and waved at it for the first time. It wanted you to see the place.',
    },
    scenes: [
      {
        title: 'Holding the String', lines: [
          tell('It wants you to hold the string. There is no string. You put out your hand anyway, and close it on nothing.'),
          tell('Up it goes, until it is only a dot. You give a small pull, to be polite.'),
          tell('And down it comes, all that way, a bit at a time, looking thoroughly caught.'),
          say('orla', 'There is no string on that. I have it in writing.'),
          tell('It would like to go again. The two of you are at it until supper.'),
        ],
      },
      {
        title: 'Second', lines: [
          tell('It lost a race today, to a dandelion seed. It comes home low over the grass, and does not look at anybody.'),
          tell('You do not say that it was the sun. You do not say that it was close.'),
          tell('You say that you were watching the whole time, and never once looked at the seed.'),
          tell('It thinks about that. Then it goes straight up, does its very best loop, and flies into the boathouse.'),
        ],
      },
    ],
    page: {
      hint: 'Hold this page by one corner. It pulls a little.',
      text: 'People ask me who is holding the string. There is no string. It knows that, and so do I. It could go up one fine morning and simply not stop, and there is no instrument for that. So I write down when it comes back. Ten past six today. Six o\'clock yesterday. It is a very plain column, and it is the first thing I would save from a fire.',
    },
  },
  cumulamb: {
    nature: 'affectionate', food: 'root', gift: 'posy', loves: 'feed', dislikes: 'practise', home: 'vane',
    acts: {
      pet: 'Your hand goes in up to the wrist. When it comes out again, it has been washed.',
      feed: 'It makes sure that you have had some. Then it eats, and has to look away, because you are so kind.',
      play: 'It lets everybody win. Then it comforts the winner, who may be finding it lonely up there.',
      talk: 'You tell it one small thing. It rains a little. It turns out that there was a bigger thing underneath.',
      rest: 'It makes itself into a pillow. You wake up rested, and happy, and in need of a towel.',
      gift: 'It waters the present. It does that with all of them. So far only the flowers have been grateful.',
      practise: 'It gives the target one soft bump, and then stays to ask how it has been.',
    },
    refuses: 'It has gone to lean on the training target, which has had a very hard life.',
    talk: [
      'It is keeping its distance. The distance is damp.',
      'It leaned on you for a moment. You are not sad. It lets you know that it can wait.',
      'It walks on the windy side of you now. You arrive dry, and it arrives sideways.',
      'It came to you in tears, and they were its own. It had never brought you those before.',
    ],
    emote: { name: 'Proud Hiccup', text: 'One hiccup, one raindrop, and a very straight face.' },
    idle: { name: 'Light Drizzle', text: 'Rains on one small spot until something green comes up.' },
    greeting: { name: 'Soft Collision', text: 'Comes at you slowly, like fog, and then all at once, like laundry.' },
    accessory: { name: 'Yellow Rain Hat', text: 'It is for the rain, and it is not the moment to say who is raining.' },
    skin: { name: 'Clearing Up', text: 'Peach and lavender, with a short piece of rainbow caught in the wool.' },
    voice: { name: 'Rain on Canvas', text: 'Soft and pattering, with the hiccup left in.' },
    errand: {
      title: 'Enough to Go Round', need: { memory: 'healed', target: 600 },
      text: 'It has never found out how much rain it has in it. It would like to give it all away and see. Give back 600 HP, to whoever needs it.',
      done: 'So there is an end to it after all. It stands there, white and light and quite empty, and begins to float off. You hold on to one corner until it has had a drink.',
    },
    scenes: [
      {
        title: 'Something in Your Eye', lines: [
          tell('You have something in your eye. That is all it is, and you tell it so.'),
          tell('It leans. It does not say anything. Your left side begins to get wet.'),
          tell('You explain that you are perfectly all right. It takes you about an hour to explain it.'),
          say('perrin', 'I came about the boat, but that can wait. Is there any room on the other side?'),
        ],
      },
      {
        title: 'Local Showers', lines: [
          tell('It is by itself at the end of the pier, raining, and hoping that people will take it for weather.'),
          tell('You do not ask. You sit down on the wet side and lean, the way it taught you.'),
          tell('After a while it hiccups. Then it tells you, in its way, and that takes most of the night.'),
          tell('In the morning there is a row of small green shoots between the boards, where the two of you were.'),
        ],
      },
    ],
    page: {
      hint: 'The ink has run on this page. It has been read quite often, by the look of it.',
      text: 'On the worst night of that year I wrote down everything it said to me, because I thought that somebody else might need it one day. Here it is, complete. It said nothing. It stood on my left until my left side was wet through. Then it went round and stood on my right. I have been given a great deal of good advice in my life, and I cannot remember any of it.',
    },
  },
  bellowhale: {
    nature: 'protective', food: 'mint', gift: 'whistle', loves: 'gift', dislikes: 'pet', home: 'drybell',
    acts: {
      pet: 'It gets wider, and wider, and then it squeaks. It is ticklish along the whole of one side.',
      feed: 'It breathes in from across the room. The snack arrives, and so do a napkin, a spoon and your left glove.',
      play: 'You throw the ball, and it breathes in at the wrong moment. You get back that ball and three others.',
      talk: 'It holds its breath, so as not to miss anything. Please remember to stop now and then.',
      rest: 'In, and out. In, and out. You were not even tired, and now you are breathing like a harbour.',
      gift: 'Somebody gave it a thing on purpose. It goes along the whole quay, showing people that it did not steal it.',
      practise: 'It breathes in, and the target leans. It breathes out, and one of you has to go and fetch the target.',
    },
    refuses: 'It is ticklish, and there are people downwind. It floats back a little, with its mouth shut.',
    talk: [
      'It nods, with its mouth shut, and keeps a worried eye on everything of yours that is loose.',
      'It gave you back your glove. You had not missed it yet. It had rather hoped to be in time.',
      'Somebody shouted at you on the quay. It breathed in, just once. They are still looking for their hat.',
      'It lets out a breath when you come in. It had been holding that one since you left.',
    ],
    emote: { name: 'All Returned', text: 'Breathes in, looks guilty, and gives everybody their things back.' },
    idle: { name: 'Not the Candle', text: 'Grows rounder and rounder, looks at the nearest flame, and does not.' },
    greeting: { name: 'Sigh of Relief', text: 'Sees you, and breathes out, so hold on to something.' },
    accessory: { name: 'Borrowed Bowler', text: 'A round black hat, breathed in by mistake, whose owner said that it looked better there.' },
    skin: { name: 'Old Squeezebox', text: 'Cherry red and ivory, with a row of pearl buttons down each side.' },
    voice: { name: 'Harbour Horn', text: 'One long low note, and now and then a boat answers it.' },
    errand: {
      title: 'The Long Breath', need: { care: 'rest', target: 4 },
      text: 'Under all the small breaths it is still holding a long one, and it cannot find the end of it alone. Rest with it 4 times, and breathe slowly, so that it can follow you.',
      done: 'On the fourth night it lets go. It takes until morning. Every flag in the harbour stands out straight, and a great many hats come home. After that it is only somebody asleep, going up and down.',
    },
    scenes: [
      {
        title: 'Eleven Matches', lines: [
          tell('It is your birthday, or somebody has decided that it is. There is a cake, and there is one candle on it.'),
          tell('It goes to the far end of the room. Then it goes outside. It looks in at the window with its mouth shut tight.'),
          say('nettie', 'Come in, love. I have more matches than you have breath.'),
          tell('It takes eleven of them. Each time it is terribly sorry, and each time she lights it again.'),
        ],
      },
      {
        title: 'In, and Out', lines: [
          tell('It is an old dream, and a bad one. You sit up in the dark, and there does not seem to be any air.'),
          tell('Outside the window something creaks, like a boat. It breathes in, very slowly, and then it waits for you.'),
          tell('It breathes out. So do you. Nobody counts, and nobody asks what the dream was.'),
          tell('A good while later you notice that it has fallen asleep out there, and that it is following you.'),
        ],
      },
    ],
    page: {
      hint: 'Open this one gently. It has been shut for years, and it is full.',
      text: 'We all laughed about that box of hats. Then one evening I followed it. It went out past the last boat, a long way, to where there was nobody left to knock over, and only there did it breathe out. All that wind, carried all that way, so as not to ruffle anyone. The next evening I went along, and stood in front of it. I have never found that hat, and I do not want it.',
    },
  },
};
