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
};
