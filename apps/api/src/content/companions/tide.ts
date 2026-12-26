import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const TIDE: Record<string, Companion> = {
  brinepup: {
    nature: 'protective', food: 'kelp', gift: 'pebble', loves: 'practise', dislikes: 'gift', home: 'drybell',
    acts: {
      pet: 'It allows this, facing outward, so that nobody can creep up on the two of you.',
      feed: 'It checks the snack for danger by eating half. Then it checks the other half.',
      play: 'You are now being rescued. It takes some time, and there is a report at the end.',
      talk: 'It listens at attention. When you finish, it nods once, as if you had given an order.',
      rest: 'It lies down across the door. You are asleep first, which is how it likes it.',
      gift: 'It thanks you, and asks who this belongs to, and goes to look for them.',
      practise: 'Stand, turn, block. Stand, turn, block. It would do this until the tide comes back.',
    },
    refuses: 'It steps back into line. Not while on duty.',
    talk: [
      'It stands beside you, but it is watching the shoreline.',
      'It has started standing on your left. That is the side you never check.',
      'When you sit down, it sits down. It has never told anybody that it sits.',
      'It scratched a second line under the oath, inside the shell. It is your name, spelled nearly right.',
    ],
    emote: { name: 'Full Salute', text: 'Paw to brow, held until you wave.' },
    idle: { name: 'Shell Check', text: 'Taps the shell all the way round, and listens for cracks.' },
    greeting: { name: 'Halt, Friend', text: 'Runs up, remembers itself, and salutes from very close by.' },
    accessory: { name: 'Harbour Neckerchief', text: 'Issued to the harbour watch. Tied by you, straightened by it.' },
    skin: { name: 'Lifeboat Paint', text: 'Red over cream, like the old rescue boats, with a brass rim on the shell.' },
    voice: { name: 'Parade Voice', text: 'Lower, louder, and only a little squeaky at the end.' },
    errand: {
      title: 'The Second Oath', need: { memory: 'struck', target: 12 },
      text: 'It wants to swear in again, with you holding the rope this time. First it means to earn it: 12 blows that somebody else did not have to take.',
      done: 'There is no bell left on that wall, so you hold the rope and it says the words. It gets one wrong. Neither of you mentions it.',
    },
    scenes: [
      {
        title: 'The Smallest Person Here', lines: [
          tell('It is late on the pier. Everyone has gone home, and it is still looking for the smallest person to stand in front of.'),
          tell('It looks left. It looks right. Then it looks up at you for a long time.'),
          say('perrin', 'Congratulations. You have been counted.'),
          tell('It turns its back on you, very straight, and glares at the sea.'),
        ],
      },
      {
        title: 'Off Duty', lines: [
          tell('It takes the shell off. You have never seen it do that. Underneath there is a flat, damp, surprised patch of fur.'),
          tell('It puts the shell on your head. It has to stand on a crate to reach.'),
          tell('For one evening you are the one on watch, and it sleeps so deeply that it snores.'),
        ],
      },
    ],
    page: {
      hint: 'Somebody has written on the last page, in pencil, and pressed hard.',
      text: 'The oath says to stand between the water and whoever is smallest. It never says what to do when the water leaves. I asked mine. It thought about it for two days. Then it came and stood between me and everything else, just to be sure.',
    },
  },
  dewmote: {
    nature: 'sleepy', food: 'plum', gift: 'marble', loves: 'rest', dislikes: 'practise', home: 'drybell',
    acts: {
      pet: 'It ripples. A long wet sleeve comes up and pats you back, twice, to see that you are all right.',
      feed: 'It eats without waking. You can watch the snack float down through the middle of it.',
      play: 'It drifts after the marble, misses, and seems to feel that the marble won fairly.',
      talk: 'It leans on the sound of your voice the way you would lean on a pillow.',
      rest: 'You lie down. It settles on your sleeve like rain that has decided to stay.',
      gift: 'It takes the present inside itself, where it turns slowly and catches the light.',
      practise: 'It did one. It would like you to know that it did one.',
    },
    refuses: 'It gets smaller, and there is a puddle. Perhaps later.',
    talk: [
      'It is asleep. It pats the bowl to check that the bowl is still there.',
      'It is asleep, but it pats your hand now instead of the bowl.',
      'It woke up for a moment, looked at you, and went back to sleep on purpose.',
      'It hums when you come in. It is still asleep. It knows your step from the bottom of a dream.',
    ],
    emote: { name: 'Sleepy Wave', text: 'One sleeve, straight up, eyes closed.' },
    idle: { name: 'Bubble Dream', text: 'A bubble grows, shows something small inside, and pops.' },
    greeting: { name: 'Awake, Briefly', text: 'Opens both eyes, which is a great deal.' },
    accessory: { name: 'Reed Nightcap', text: 'Woven from marsh reed. It has never once been taken off.' },
    skin: { name: 'Moonlit Basin', text: 'Deep blue and silver, with stars that are not in tonight\'s sky.' },
    voice: { name: 'Underwater Voice', text: 'The same yawns, heard from the bottom of a bath.' },
    errand: {
      title: 'One Whole Night', need: { care: 'rest', target: 3 },
      text: 'It has been checking on everybody in its sleep. Rest with it 3 times, so that for once somebody checks on it.',
      done: 'You stay until morning. It does not pat anything all night. When it wakes, it looks as if it has been somewhere far away and liked it.',
    },
    scenes: [
      {
        title: 'The Loud Morning', lines: [
          tell('Somebody drops a tray. It shrinks to the size of a plum, and there is water on the floor.'),
          tell('You sit down next to the puddle and say nothing at all for a while. This turns out to be correct.'),
          tell('A small wet sleeve comes out of the puddle and takes hold of your bootlace.'),
        ],
      },
      {
        title: 'What It Dreams About', lines: [
          tell('Tonight there is a picture in the bubble. It is a harbour with the tide in, and every boat afloat.'),
          tell('There is a small figure on the pier. It has your coat, and the coat is drawn very carefully.'),
          say('nettie', 'They only dream about places they have been, love. Or about ones they mean to go to.'),
        ],
      },
    ],
    page: {
      hint: 'This page is slightly damp, and has been for years.',
      text: 'A Dewmote is only rain that stopped to look at somebody. That is the whole science of it. Everything else in this chapter is about how long they stay, and the answer is that nobody has ever seen one leave a person it knew.',
    },
  },
  strandelope: {
    nature: 'shy', food: 'mint', gift: 'ribbon', loves: 'talk', dislikes: 'play', home: 'stillwater',
    acts: {
      pet: 'It lets your hand arrive. It had moved to the right spot before you decided to.',
      feed: 'It takes the food politely, and looks at the cup you were about to knock over.',
      play: 'It is hard to surprise. It pretends, a moment too early, to be kind.',
      talk: 'It answers what you were going to say next. You both laugh, one after the other.',
      rest: 'You sit down together before either of you is tired. Then you are, and it is ready.',
      gift: 'It has already made room on its horns. The ribbon fits.',
      practise: 'It strikes where the target is going to be. The target goes there, looking resigned.',
    },
    refuses: 'It is no longer standing there. It left just before you reached out.',
    talk: [
      'It looks at the place where you will be in a minute. It does not look at you.',
      'It told you it would rain. It did not say how it knew that you had washing out.',
      'It looked at you today. At you, now, and not at where you were going.',
      'It has stopped looking ahead when you are here. It says, in its way, that it would rather not know.',
    ],
    emote: { name: 'After You', text: 'Bows, and steps aside for something that has not come round the corner yet.' },
    idle: { name: 'Ring on Water', text: 'Touches the ground with one hoof, and watches the ripple go out.' },
    greeting: { name: 'Already Here', text: 'Is standing at your side before you finish saying its name.' },
    accessory: { name: 'Tide Bells', text: 'Three small bells on the horns. They ring slightly before it moves.' },
    skin: { name: 'First Light', text: 'Rose and pearl, the colour of a sea that is about to have a morning.' },
    voice: { name: 'Early Echo', text: 'The echo comes first, and the call comes after.' },
    errand: {
      title: 'The Thing It Saw', need: { visit: 'stillwater', target: 1 },
      text: 'It keeps looking at one empty spot in the air. Take it to the Standing Sea, where it first saw whatever it was.',
      done: 'At the foot of the wave it stops, and looks at the empty spot, and then at you standing in it. So that was all. It had been waiting for you to arrive.',
    },
    scenes: [
      {
        title: 'The Cup', lines: [
          tell('You drop a cup. It is caught before it leaves your hand.'),
          tell('It looks embarrassed. It seems to be deciding whether that was rude.'),
          say('orla', 'It could tell you how everything ends, you know. I asked. It told me about lunch.'),
        ],
      },
      {
        title: 'A Day It Did Not Look', lines: [
          tell('It walks beside you all afternoon, bumping into things. A gate. A bucket. Oddment.'),
          tell('It takes you some time to understand. It has closed its eyes to what comes next.'),
          tell('At the end of the jetty a wave wets both of you to the knees. It jumps. It has never been so pleased.'),
        ],
      },
    ],
    page: {
      hint: 'There is a page here that was written before the book was printed.',
      text: 'People ask what it sees. I think they have it backwards. It does not see what will happen. It sees who will be there. That is why it was never afraid of the wave, and why it wept, once, on an ordinary quay on an ordinary Tuesday, and would not stop until somebody came.',
    },
  },
  inkeeper: {
    nature: 'protective', food: 'kelp', gift: 'pebble', loves: 'feed', dislikes: 'play', home: 'drybell',
    acts: {
      pet: 'It holds still for exactly as long as the soup allows. Then it pats you back, twice, with a warm spoon.',
      feed: 'It is so used to handing out bowls that it takes one from you and looks round for whoever it is for.',
      play: 'You hide its ladle. It has seven others. It carries on serving, and looks at you over the pot.',
      talk: 'It polishes the same cup the whole time you are talking. When you have finished, the cup is full and in front of you.',
      rest: 'It turns the lamp down, but not out. There may still be somebody on the road.',
      gift: 'It finds the best place on the shelf, moves the clock for it, and tells every guest about it without a word.',
      practise: 'It throws one ink pot, perfectly, over a shoulder, while tasting something. It could do this all along.',
    },
    refuses: 'Four arms are full and the other four are pointing at a chair. First you sit down.',
    talk: [
      'It asks how many you are. You say one. It lays for two, and does not make a thing of it.',
      'It has worked out how you like your tea. You never told it. You have never had it like that before, either, and it is right.',
      'It tells you about a house with light under the door. It has never been outside of that dream, and it describes the wind very well.',
      'It gives you a key. The cask has no lock. It has thought about that, and gives you the key anyway.',
    ],
    emote: { name: 'On the House', text: 'Slides a full bowl along an invisible counter, and stops it with one arm just before the edge.' },
    idle: { name: 'Last Orders', text: 'Counts the cups, counts the guests, and puts another cup out.' },
    greeting: { name: 'Your Usual Place', text: 'Dusts off a spot beside it with two arms and waves you over with four.' },
    accessory: { name: 'Night Porter\'s Cap', text: 'Dark blue, with a small brass anchor. It lifts it for everybody, even for seagulls.' },
    skin: { name: 'Midwinter in Harbour', text: 'Dark red, with snow on the rim of the cask, green boughs round it, and a stove that burns gold.' },
    voice: { name: 'After Closing', text: 'Low and round and close, the way people talk when the chairs are already on the tables.' },
    errand: {
      title: 'Room for One More', need: { care: 'feed', target: 6 },
      text: 'It has taken in ten guests, and it is laid for eleven. It would like to practise being ready. Give somebody something good to eat, six times, and let it watch how you do it.',
      done: 'It has filled three pages with drawings of your hands. That evening it sets the eleventh place without looking at the door, and for the first time it sits down at the table as well.',
    },
    scenes: [
      {
        title: 'Nobody Ordered This', lines: [
          tell('There is a storm, a small one. Three gulls, a crab and Oddment have somehow all ended up around the cask.'),
          say('odd', 'I was only passing. I have been passing for an hour. It keeps giving me gravy.'),
          tell('It puts a bowl in front of the crab. It thinks, and cuts the bread smaller.'),
          say('odd', 'The gulls stole a fork. It gave them a knife to go with it.'),
          tell('Nobody says anything else until the bowls are empty. It is a comfortable sort of nobody.'),
        ],
      },
      {
        title: 'The Other Side of the Door', lines: [
          tell('It cannot sleep. You find it outside the cask, on the mat, in the wind, looking at its own door.'),
          tell('There is light under it. It has never seen that from this side. It was always the one who was in.'),
          tell('You sit down next to it. After a while you get up, go in, and knock from the inside.'),
          tell('It looks at you when you open. It wipes all eight arms on the mat, very thoroughly, and takes off its cap.'),
          tell('You ask how many they are. It holds up one arm. You lay for two.'),
        ],
      },
    ],
    page: {
      hint: 'This page smells of soup.',
      text: 'I came in to ask it some questions for this book. It gave me a bowl and I ate it, and then I had no questions. I have gone back eleven times now and it is always the same. If you are reading this in order to know what an Inkeeper is: it is late, and you are cold, and somebody has seen you coming and has already put another cup out.',
    },
  },
  cupidkodok: {
    nature: 'affectionate', food: 'plum', gift: 'posy', loves: 'gift', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'It is cool and smooth. Under your palm, something small and pink begins to go much faster.',
      feed: 'It eats half and wraps up the rest. There is a name on the parcel before you can look over its shoulder.',
      play: 'You can see its heart through the reeds, going like a drum. You say loudly that you cannot find it anywhere.',
      talk: 'You say that it is nothing. It writes down "nothing", and waits politely for the rest of the sentence.',
      rest: 'It leans on you and shuts its eyes. One beat is yours and one is its own, and after a while you lose count.',
      gift: 'It looks for the address, on the front, on the back, and underneath. It takes some time to see that this one has arrived.',
      practise: 'It puts one drop exactly in the middle of the target. The target seems a good deal calmer now.',
    },
    refuses: 'It lowers the bow. An arrow is for somebody, and there is nobody standing there.',
    talk: [
      'It looks at you, and at somebody across the quay, and at you. It does not explain. It has begun to hum.',
      'It asks who you were going to write to. You had not told anyone that you were going to write.',
      'It has begun to tell you what people meant to say. Perrin thinks that you are all right, it turns out.',
      'It has been to every house on five islands. Tonight it came to yours with an empty bag, and stayed.',
    ],
    emote: { name: 'Heart in Its Throat', text: 'Takes a breath, and its throat goes round and pink, and glows.' },
    idle: { name: 'Checking the Post', text: 'Reads an envelope, sighs, and moves it to the top of the pile.' },
    greeting: { name: 'Special Delivery', text: 'Hops over with both arms out, as if you were the parcel.' },
    accessory: { name: 'Postmaster\'s Cap', text: 'Red, with a brass badge, and slightly too large. Nobody can find out who appointed it.' },
    skin: { name: 'Moonlit Post', text: 'Pale blue glass and night blue wings with stars on them, a silver bow, and a heart like a lamp that was left on.' },
    voice: { name: 'Read Aloud', text: 'Slow and clear, like somebody reading you a letter that they did not write.' },
    errand: {
      title: 'To the Wave, With Care', need: { visit: 'stillwater', target: 1 },
      text: 'One of the four letters was never delivered. Tobin had written to a wave, and nobody knew where to knock. Go to the Standing Sea together, so that it can finish the round.',
      done: 'It reads the letter to all that water, down to the last word. For some time nothing happens, politely. Then one small ripple comes up the sand, wets your boots, and goes back. It had been asked nicely.',
    },
    scenes: [
      {
        title: 'Not Who You Thought', lines: [
          tell('It draws the bow at breakfast, shuts one eye, and lets go. The drop crosses the whole quay and lands on Oddment.'),
          tell('Oddment stops, goes indoors, comes out again with a small box, and walks it over to Perrin.'),
          say('perrin', 'That is my good button. I lost that nine years ago. You told me that you had never seen it.'),
          say('odd', 'I liked it. Then I liked you, and by that time it was awkward.'),
          tell('The two of them have their tea together on the harbour wall. It takes out a little book, and ticks something off.'),
        ],
      },
      {
        title: 'Its Own Handwriting', lines: [
          tell('It has had a clean sheet of paper in front of it since supper. It has delivered hundreds of letters, and never had to write one.'),
          tell('It puts down a word and crosses it out. It looks at you, and then very quickly at the lamp.'),
          tell('In the end it lays the pencil aside. It comes and stands in front of you, with the light behind it, and holds still.'),
          tell('You can see right through it. There is its heart, small and pink, going as fast as it can, and that is the whole letter.'),
          tell('You take your time over it. Then you tell it that this one has arrived.'),
        ],
      },
    ],
    page: {
      hint: 'This page is still sealed. It has your name on it.',
      text: 'Everybody asks how it can be so sure of hitting the right one. I went along for a week to find out. It shot a baker, a bailiff, a boy with a stone in his hand, and a door that had been shut for years. Cupidkodok does not choose. That is why it has never missed. It has not yet met the wrong person.',
    },
  },
  tboy: {
    nature: 'protective', food: 'kelp', gift: 'ribbon', loves: 'pet', dislikes: 'rest', home: 'drybell',
    acts: {
      pet: 'You rub the salt off his brass with your sleeve. He stands so straight that something in him rings.',
      feed: 'He asks whether the rest of the crew has eaten. You are the rest of the crew. You both have a cracker.',
      play: 'You push him over. He comes back up. By the fourth time he is laughing, and that makes him easier to push.',
      talk: 'He wants to know your last port, and your cargo, and if it was rough. It was, rather. You had not told anyone.',
      rest: 'He lies down. He is up again. He lies down properly. He is up again. It is how he is built, he says.',
      gift: 'He runs it up his mast at once. In flags it means "all well", or "send more rope". He can never remember.',
      practise: 'He lets the target knock him over. The target had made no plans for what comes after that.',
    },
    refuses: 'He is not tired. Somebody might come in tonight, and what would they steer by?',
    talk: [
      'He salutes, and asks which way you are bound. You say that you are only going to the shop. He makes a note of it.',
      'He asks if you are a ship. You say no. He goes on saluting, in case you are only being modest.',
      'He told you about the channel. It was deep, he said, and very blue, and on a good morning there was a queue.',
      'When you talk, he does not look past you at the water any more. He waits for that until you are safely home.',
    ],
    emote: { name: 'Over and Back', text: 'Tips right over, thinks about it, and comes up saluting.' },
    idle: { name: 'Nothing to Report', text: 'Looks along the whole horizon from left to right, and gives one small ring.' },
    greeting: { name: 'Welcome In', text: 'Rings you in from the gate, and tells you which side is deep.' },
    accessory: { name: 'Captain\'s Cap', text: 'White top, black peak, gold braid. A captain ought to have a ship, and nobody is going to tell him.' },
    skin: { name: 'Fresh Paint', text: 'Harbour yellow under one very generous coat of white. The brush is still in, and nobody has told him about the drips.' },
    voice: { name: 'Across the Water', text: 'The same bell, as you hear it from a boat that has just seen the harbour.' },
    errand: {
      title: 'The Harbour Log', need: { memory: 'wins', target: 12 },
      text: 'He keeps the log for his channel, and nobody has come in for years. He would dearly like to write something. Win 12 battles together, and he will enter each of them.',
      done: 'There are twelve lines. Under "vessel" it has your name, twelve times, and under "cargo" it says "all of us". There is a last column, for remarks. He has written "safely in", and underlined it.',
    },
    scenes: [
      {
        title: 'From the South, White', lines: [
          tell('There is something on the horizon. He falls over with excitement, comes back up, and rings for all hands.'),
          tell('It takes an hour to drift in. It is a bath. There is a goose in it.'),
          say('perrin', 'That is not a ship. I say this as a friend.'),
          tell('He looks at the goose, and the goose looks at him. He salutes, and holds it. Very slowly, the goose puts its head up.'),
          tell('In the log it says: one bath, white, from the south. One passenger. No complaints.'),
        ],
      },
      {
        title: 'The Horn', lines: [
          tell('The fog is down, and he will not come in. You bring him a blanket, and then you stay, because it is that sort of fog.'),
          tell('Long after midnight there is a sound you do not know. It is ropes, and water going by along wood, and somebody calling out numbers.'),
          tell('She comes out of the white as tall as a street, with every lamp lit. She does not want his channel. She only needs to know where the rocks are.'),
          tell('He does not salute. He forgets to. He rings, and he rings, until her stern light has gone safely past.'),
          tell('Far out a horn sounds three times, which is thank you. He has tipped over. He salutes from there, lying on his side, and so do you.'),
        ],
      },
    ],
    page: {
      hint: 'Somebody has painted over one word on this page, and then thought better of it.',
      text: 'I painted twenty buoys that spring, up to my chest in cold water, with the brush in my teeth. Nineteen of them never asked me what it said. This one did. I was tired, and I told him, "It says you." He was so pleased that he rang. I read later that the U had come off. TBoy, then. I have never been prouder of a mistake.',
    },
  },
};
