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
  nyaminyut: {
    nature: 'mischievous', food: 'kelp', gift: 'whistle', loves: 'feed', dislikes: 'rest', home: 'stillwater',
    acts: {
      pet: 'You pat it where it is fullest. Something in there goes nyut against your hand, and it looks up to see if you noticed.',
      feed: 'Nyam. You ask whether that was nice. It has eaten the question as well, and would like another.',
      play: 'You throw a ball at the wall, and it eats the bounce. The ball comes back to you without a sound.',
      talk: 'It listens with its mouth open. By the end you are several words short, and you feel much better.',
      rest: 'It goes quiet. Then you hear it: a beach, very far down, at night. Neither of you says anything until morning.',
      gift: 'It swallows your present whole, looks pleased, and brings it up again at bedtime to have another look.',
      practise: 'It eats the thump before the target can make one. The target falls over in silence, which is worse.',
    },
    refuses: 'It will not settle. When it is quiet it can hear what it ate, and it would sooner have a snack.',
    talk: [
      'You say hello. It eats that, and sits there looking at you, chewing.',
      'You say hello. A little later it says hello, in your voice, to find out what it is like.',
      'It asked you to say your name once more, slowly. It is keeping a spare.',
      'It opened up and let you listen. There was the sea, in and out, and somewhere near the edge of it, your name.',
    ],
    emote: { name: 'Nyam, Nyut', text: 'One large bite of nothing, and then a throb that moves the cups.' },
    idle: { name: 'Something Repeating', text: 'Hiccups, and a door slams that is not in this house.' },
    greeting: { name: 'Saved You Some', text: 'Opens wide when it sees you, and out comes your own laugh from last week.' },
    accessory: { name: 'Soup Lid', text: 'Tin, with a knob on top. It was only borrowed. The soup is being very good about it.' },
    skin: { name: 'Midnight Snack', text: 'Night blue cloth and red cord, with chopsticks behind one ear, and no regrets.' },
    voice: { name: 'From the Bottom', text: 'The same gulp, from a long way down. There is no echo. You know why.' },
    errand: {
      title: 'Fifteen Good Thumps', need: { memory: 'struck', target: 15 },
      text: 'Every blow makes a nice round thump, and it has decided that they should not go to waste. Take 15 hits, so that it has enough of them to do something with.',
      done: 'After supper it lets them out, one behind the other. It is a tune. It is very nearly a good one. Moth begins to stamp, and soon there are six people in the yard, dancing to the worst week you have had.',
    },
    scenes: [
      {
        title: 'A Very Peaceful Breakfast', lines: [
          tell('Breakfast is lovely and peaceful. It takes you some time to work out that this is because there is no sound.'),
          tell('Perrin is standing in the door and shouting about something. You can see that it is a good speech. You pour more tea.'),
          tell('Behind the stove somebody is holding its breath, and looks extremely full.'),
          tell('Then it hiccups. The whole morning comes out in one go: two spoons, a gull, the kettle, and all of Perrin.'),
          say('perrin', 'And another thing. No. No, that was everything.'),
        ],
      },
      {
        title: 'The Top Button', lines: [
          tell('You are telling it about somebody you have not seen for a very long time. You can still see the coat. The voice has gone.'),
          tell('It goes still. It seems to be looking for something, a long way down.'),
          tell('Then it opens, only a little, and a voice on a pier, years ago, tells a child to do up that top button.'),
          tell('It has eaten at every harbour there is, and nobody ever came back for this one. It did not know that it was yours.'),
          tell('You ask to hear it again. It is no smaller the second time, or the tenth. It has been keeping it warm.'),
        ],
      },
    ],
    page: {
      hint: 'Read this page out loud. Nothing will come back.',
      text: 'We always said that it was greedy, and it is. But I have watched what it goes for. It never takes a word while you are using it. It waits until you have finished, and let it fall. A shout off a cliff. A good night to an empty room. There it is, with its mouth open, so that nothing anybody ever said should hit the ground.',
    },
  },
  parasquall: {
    nature: 'curious', food: 'root', gift: 'marble', loves: 'gift', dislikes: 'pet', home: 'vane',
    acts: {
      pet: 'You stroke it the right way, and it purrs like rain. You stroke it the wrong way. It takes ten minutes to fold.',
      feed: 'It asks what is in it. You tell it. It asks what is in that. The snack has gone by the time you get to salt.',
      play: 'It hides among the umbrellas, which would be perfect, but an arm keeps coming out to try on the hats.',
      talk: 'It asks you one question, and then what is behind the answer, and then what you keep behind that.',
      rest: 'It opens over you. It is not raining. It keeps one arm out to be sure, and looks more hopeful than it should.',
      gift: 'It shakes it, weighs it, listens to it, and guesses. It is wrong, and has never been so happy.',
      practise: 'It brings along a bit of weather for the occasion. The target was not dressed for it.',
    },
    refuses: 'There is a pop, and you are looking at the lining. It has gone next door to put itself straight.',
    talk: [
      'It has been in your left pocket. It would like to say how sorry it is about your left pocket.',
      'It knows what you had for lunch on Monday. It would like to know why.',
      'It found the thing that you keep right at the bottom of the bag. It put it back, and did not ask.',
      'You told it something that is not in any pocket. It closed up tight round that, so that it should not get wet.',
    ],
    emote: { name: 'Wrong Way Out', text: 'Blows inside out, and finds you just as interesting from there.' },
    idle: { name: 'Only Looking', text: 'Lets one arm wander off by itself, and is surprised at what it brings back.' },
    greeting: { name: 'Chance of Showers', text: 'Drifts in, drips on you, and asks what is in the bag.' },
    accessory: { name: 'Very Small Umbrella', text: 'In case of rain. You have told it that it does not need one. It asked who told you that.' },
    skin: { name: 'Clear Skies', text: 'Sunny yellow under a morning blue brim, with small white clouds that it has been told are staying.' },
    voice: { name: 'Wet Whistle', text: 'Quick and bubbling, like three questions asked through a mouthful of rain.' },
    errand: {
      title: 'A List of Rains', need: { memory: 'rains', target: 3 },
      text: 'It keeps a list of all the kinds of rain, and there is one that it has only seen from a porch. Win 3 battles in Spring Tide with it, so that it can write that one down.',
      done: 'It took all three to find the word. It puts it at the bottom of the list, folds the list up small, and slips it into your pocket, in case you are ever somewhere dry and would like one.',
    },
    scenes: [
      {
        title: 'The Second Drawer Down', lines: [
          tell('In Orla\'s desk there is one drawer that is locked. It has been sitting in front of it for two days, looking at other things.'),
          say('orla', 'It is not a secret. It is a drawer. If it were relevant, I would have told you.'),
          tell('That night it gets one arm in at the back. It feels about, and then it goes very quiet.'),
          tell('There is a row of peppermints in there, and a card in very neat writing: "For bad days. One each." There are not many left.'),
          tell('In the morning the drawer is still locked. There is one peppermint more than there was, and it is slightly damp.'),
        ],
      },
      {
        title: 'Whose It Was', lines: [
          tell('You have been standing in the rain for an hour, and have not noticed. It has, from the porch.'),
          tell('It comes out, and it does not ask you anything. This is so unlike it that you look up.'),
          tell('It has opened over you as wide as it goes. It has you by the sleeve, and the collar, and both hands.'),
          tell('It has been through every bag on five islands, to find the name of whoever let go of it. It is not looking in yours. It is only holding on.'),
        ],
      },
    ],
    page: {
      hint: 'Somebody has read this page before you, and dripped on it.',
      text: 'It went through my desk, my coat, and the tin under the stairs, and I lost my temper. What are you looking for, I said. Parasquall thought it over. Then it laid them out on the floor for me: a ticket, a ribbon, half a drawing of a boat. They were all things that I had been looking for myself, one year, and had stopped.',
    },
  },
};
