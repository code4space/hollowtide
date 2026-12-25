import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const VENOM: Record<string, Companion> = {
  nudibrat: {
    nature: 'mischievous', food: 'mint', gift: 'posy', loves: 'feed', dislikes: 'gift', home: 'drybell',
    acts: {
      pet: 'You may stroke it. Your hand will smell of drain until tomorrow, and it hopes you will think of it.',
      feed: 'One bite, a long think, and a nod. The rest is yours. This is an honour, and it is damp.',
      play: 'It has your left boot. It does not want the boot. It wants to see your face without the boot.',
      talk: 'You tell it that it is disgusting. It has never been so proud. It turns round, so that you can start on the back.',
      rest: 'It pretends to sleep. You pretend to sleep. One of you wakes up with orange spots.',
      gift: 'It takes one bite out of the middle and wears the rest. For a moment it forgets to be awful.',
      practise: 'It hits the target once, goes round the back to see if the target is crying, and hits it again.',
    },
    refuses: 'It puts that back in your bag, so that it can steal it later. Being handed things is no fun.',
    talk: [
      'It makes a rude noise at you, and watches closely to see what you will do about it.',
      'It makes the same rude noise, but it waits until you are looking. It has begun to save you the good ones.',
      'Every night it takes the first bite of your supper, and then it makes you wait a full minute. You had thought it was being greedy.',
      'It gave you a whole biscuit today. There is no bite in it. You both know what that cost.',
    ],
    emote: { name: 'The Worst Face', text: 'Pulls the rudest face it knows, and holds it until somebody laughs.' },
    idle: { name: 'One Bite Each', text: 'Takes a small bite of whatever is nearest, thinks, and puts it back the wrong way round.' },
    greeting: { name: 'Rude Fanfare', text: 'Blows one long rude note when it sees you, and a longer one if you have been away.' },
    accessory: { name: 'Perrin\'s Other Cap', text: 'A blue ferry cap with one bite out of the brim. Perrin has stopped asking.' },
    skin: { name: 'Last Stall Open', text: 'Ink black and lime, with a frill that glows orange for anyone who comes late.' },
    voice: { name: 'Polite Voice', text: 'Lovely tone, perfect manners. It is the rudest thing it has ever done.' },
    errand: {
      title: 'Official Taster', need: { memory: 'poisoned', target: 12 },
      text: 'It wants to be taken on as your taster, with a paper that says so. First it means to prove that it knows the subject: poison 12 foes.',
      done: 'You write it a reference. It looks at every word, takes one bite out of the corner, and puts the rest somewhere safe. It has the job. It has had the job for months.',
    },
    scenes: [
      {
        title: 'The Forty-First Plum', lines: [
          tell('Perrin has left one plum on the ferry rail, on a saucer, and gone to look at something else.'),
          tell('It looks at the plum. It looks at Perrin\'s back. It does not touch the plum. This goes on for a quarter of an hour.'),
          say('perrin', 'Now I am worried. That one was for you. Eat it, you horrible thing.'),
          tell('One bite. It puts the plum back on the saucer. Everybody on the boat feels much better.'),
        ],
      },
      {
        title: 'Soup With a Note', lines: [
          tell('Somebody has left a pot of soup for you, with a very nice note. It takes its one bite, thinks, and goes a new sort of green.'),
          tell('The rest goes down the drain, and the pot after it. Then it makes a noise at the empty road that you would not repeat to anyone.'),
          tell('By morning it is perfectly well. Nothing in that soup was as bad for you as it is.'),
          tell('You say thank you, and you mean it. It has a face for everything. It goes through all of them, and it has none for this.'),
        ],
      },
    ],
    page: {
      hint: 'The corner of this page has been bitten off, quite neatly.',
      text: 'I asked at the night market why it never finishes anything. It did once, they said, when it was very small. It ate a whole cake, down to the plate, and then there was no cake. It sat and looked at the plate until they closed. Mine has taken one bite out of nearly everything I own. I think it means to stay.',
    },
  },
  tonicat: {
    nature: 'curious', food: 'plum', gift: 'pebble', loves: 'rest', dislikes: 'pet', home: 'kiln',
    acts: {
      pet: 'It allows one stroke, takes your pulse through the palm, and puts you down as nervous.',
      feed: 'It sniffs the snack, sniffs you, and eats in a way that makes it clear this is research.',
      play: 'It catches the string at the first try, and ties it round your wrist in a very professional bandage.',
      talk: 'It asks, with its head on one side, how long you have had that. You did not know that you had anything.',
      rest: 'It settles on the exact spot that has ached since Tuesday. You had told nobody about Tuesday.',
      gift: 'It puts the present against your chest and listens to it. Then it listens to you, to compare.',
      practise: 'It knocks the target down, opens its notes, and examines the target for injuries. There are several.',
    },
    refuses: 'It steps out from under your hand. It does the examining here.',
    talk: [
      'It looks into one of your eyes, then the other, and leaves without telling you the result.',
      'It has started to keep notes on you. You are allowed to know that there are notes.',
      'It asked where it hurts. Then it stayed for the whole answer, which was long, and was not about the knee.',
      'It let you read the notes at last. Everybody else has an illness next to their name. Next to yours it only says: mine.',
    ],
    emote: { name: 'Say Aah', text: 'Opens its mouth very wide, to show you how it is done.' },
    idle: { name: 'Taking Its Pulse', text: 'Puts a paw to its own wrist, counts, and looks impressed.' },
    greeting: { name: 'Quick Once-Over', text: 'Walks right round you, looking for damage, and only then says hello.' },
    accessory: { name: 'Doctor\'s Mirror', text: 'A round silver mirror on a leather headband. It can see down your throat from the door.' },
    skin: { name: 'Rose Cordial', text: 'Cream and rose pink, with a gold cork, and something fizzy in the bottle.' },
    voice: { name: 'Bedside Voice', text: 'Low, warm and certain. People feel better, and then a little worse when it stops.' },
    errand: {
      title: 'The Last Patient', need: { memory: 'healed', target: 600 },
      text: 'It has promised to sit down as soon as it has finished its round. The round is not finished until it has given back 600 HP.',
      done: 'It shuts the notes and sits down. After a while it holds out one paw, without looking at you. There is a splinter in it. It has been there since spring.',
    },
    scenes: [
      {
        title: 'The Missing Jam', lines: [
          tell('There is plum juice on its chin. There are three plum stones behind the kettle, in a tidy row.'),
          tell('You say nothing. It says nothing. It begins, very calmly, to examine you for spots.'),
          say('tobin', 'It told me that sweet things were bad for my chest. It took away my jam.'),
          tell('It turns to the wall. The wall, apparently, has a temperature, and cannot be left.'),
        ],
      },
      {
        title: 'The Other Direction', lines: [
          tell('You have a cold. It is not much of a cold. It puts you to bed at four in the afternoon.'),
          tell('All night it sits up against you and breathes slowly, so that you can see how it is done.'),
          tell('In the morning you are well, and it sneezes. It looks astonished. Nobody ever told it that these things can go the other way.'),
          tell('You give it the warm half of the bed, and a spoon of its own medicine. It takes it. It makes a terrible face, and forgives you by noon.'),
        ],
      },
    ],
    page: {
      hint: 'A label is stuck across this page, in a hand that nobody can read.',
      text: 'It took me a year to read the label. I asked the neighbours, the harbour, and a man who is good with knots. It says to take one lap, twice a day, with company. It says there are no side effects. Then that is crossed out, and it says that you will not want to get up. Repeat until better. Repeat when better.',
    },
  },
  bogre: {
    nature: 'sleepy', food: 'mint', gift: 'whistle', loves: 'talk', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'It goes very still, in case it moves and you are startled. The frog has something to say about your hands.',
      feed: 'It eats the snack, the paper and the bag, and asks, very quietly, whether you were using the chair.',
      play: 'You hide. It looks for you in all the places where you are not, so that you can have a longer turn.',
      talk: 'It says hello. It says hello to your boots as well, and asks them if they had far to come.',
      rest: 'It lies down slowly, so as not to wake the floor. You get the dry part. There was only one dry part.',
      gift: 'It thanks you four times and tucks the present into its cheek, with the best things. The frog asks where the other one is.',
      practise: 'It holds the target gently by both sides until the target has calmed down. They both seem better for it.',
    },
    refuses: 'It looks at the target. The target never hurt anybody. It would rather sit down, if that is all right.',
    talk: [
      'It says excuse me, although you are the one who is standing on it.',
      'The frog is rude about your coat. It looks at the ground, and waits to find out if you are angry.',
      'It hands you a glove that you have not missed yet. The glove is warm. You decide not to ask.',
      'The frog has moved over. There is a place on the other shoulder now, and somebody has dusted it.',
    ],
    emote: { name: 'So Very Sorry', text: 'Bows to the nearest piece of furniture, and waits to be forgiven.' },
    idle: { name: 'Frog on Duty', text: 'Its eyes close. The frog\'s eyes open, one after the other, and look you up and down.' },
    greeting: { name: 'Excuse Me, Hello', text: 'Rises slowly out of nowhere, and lifts one hand, as if it had a question.' },
    accessory: { name: 'Lily Pad Hat', text: 'One round green leaf and one white flower. It keeps the sun off the frog as well.' },
    skin: { name: 'Iris Season', text: 'Blue clay and fresh green, with yellow irises where the reeds were.' },
    voice: { name: 'Bucket Voice', text: 'Deep, soft and slightly late, as if it had been pulled up from a well.' },
    errand: {
      title: 'What It Looks Like From There', need: { visit: 'vane', target: 1 },
      text: 'It has always been the lowest thing for miles, and it wonders how that looks from above. Take it to the Vane Stacks, where there is plenty of above.',
      done: 'It stands at the top and holds on to the railing, and to you. Far down there is a small brown smudge, and that is home. It waves. After a while it says that it ought to get back, in case something falls.',
    },
    scenes: [
      {
        title: 'Lost Property', lines: [
          tell('It has laid them out on a plank: a spoon, a door key, eleven buttons and half a letter. It has polished everything, even the letter.'),
          say('odd', 'That is my uncle\'s spoon. We blamed my aunt for that spoon. She moved away.'),
          tell('It is so sorry about the aunt that it has to sit down. The plank breaks. It is sorry about the plank.'),
          tell('Then it coughs politely, and gives you one more thing. It is your other glove.'),
        ],
      },
      {
        title: 'The Dry Part', lines: [
          tell('It rains all night. The tent gives up at two, and the ground gives up a little later.'),
          tell('Something large says excuse me, lies down on its back in the wet, and is quiet. It takes you a moment to see that this is your bed.'),
          tell('It is warm, and it goes gently up and down. You are nearly asleep when a very small voice wishes you goodnight.'),
          tell('In the morning the frog denies everything.'),
        ],
      },
    ],
    page: {
      hint: 'There are two muddy prints on this page. One is enormous, and one has webbed toes.',
      text: 'Everything falls down in the end. Rain does, and keys, and people. I used to think that this was the sad part. Then one night I went through the boardwalk, in the dark, a long way from anybody, and landed on something warm. It said that it was sorry to be in the way. I have not been afraid of falling since.',
    },
  },
  threadle: {
    nature: 'shy', food: 'plum', gift: 'ribbon', loves: 'rest', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'You hold out one finger and look at the wall. After a while somebody takes hold of it, and shakes it once.',
      feed: 'It takes the crumb that you dropped. You drop another. You are both pretending that you are clumsy.',
      play: 'It makes you a gate out of string, and a boat. Then it makes a small bright house, looks at you, and undoes it.',
      talk: 'It will only answer if you are looking at something else. You have grown very fond of that window.',
      rest: 'You fall asleep by the stove. When you wake up there is something over your knees, and it glows.',
      gift: 'It takes hold of one loose end, and pulls, until there is no present, only a lot of lovely thread.',
      practise: 'It throws one thread at the target, and says sorry. The target cannot get up, and does not seem to want to.',
    },
    refuses: 'It is in the corner, under something that shines. It hopes you will think that the corner is empty.',
    talk: [
      'You said good evening to an empty corner. The corner began to glow, and then tried to look as if it had not.',
      'It let a thread down as far as your ear, and said something. You had to guess what. You guessed right.',
      'It has started to work where you can see it. You have started not to say anything about that.',
      'It came out into the middle of the floor, in broad daylight, and asked if you would hold the other end.',
    ],
    emote: { name: 'Nothing to See', text: 'Pulls something bright over its head, and is now much easier to find.' },
    idle: { name: 'Dropped Stitch', text: 'Stops, counts back, finds the place, and goes on as if nobody had seen.' },
    greeting: { name: 'By a Thread', text: 'Winds itself in along a thread that it had tied to you this morning.' },
    accessory: { name: 'Thimble Helmet', text: 'Silver, with one dent. It is for protection against people who mean well.' },
    skin: { name: 'Dawn Silk', text: 'Rose and apricot, with legs like fine gold wire, and a web the colour of six o\'clock.' },
    voice: { name: 'Fine Stitches', text: 'Tiny, quick and even, with a small knot at the end.' },
    errand: {
      title: 'Three Threads Short', need: { care: 'gift', target: 3 },
      text: 'It is making something, and it is three threads short. It would never ask. It has only hung up three empty pegs where you cannot help seeing them. Give it 3 presents.',
      done: 'It is a scarf. All three of your presents are in it, if you know where to look. It is round your neck before you can say anything, and the corner by the stove is trying very hard to look empty.',
    },
    scenes: [
      {
        title: 'The Hole in the Pocket', lines: [
          tell('Perrin has had a hole in the left pocket for as long as anybody can remember. This morning there is no hole, and the pocket glows.'),
          say('perrin', 'I liked that hole. Everything I ever lost was in the lining. I knew where I was with it.'),
          tell('Under the bench somebody hears this, and goes pale. So does the bench, which was being lit from below.'),
          tell('Next morning the hole is back, in the same place, and just as big. All round the edge there is a fine gold stitch, so that it will never get any worse.'),
        ],
      },
      {
        title: 'All the Way to the End', lines: [
          tell('It has finished something large. It has worked on it for months, behind a cloth, and you have been careful not to ask.'),
          tell('It takes the cloth down. It is the whole year. There is the day on the ferry, and the rain, and the pie, and you, over and over, in gold.'),
          tell('It stays exactly where it is, with all its knees shaking. It looks straight at you, and it waits.'),
          tell('So you say it. You say it very quietly. It shuts its eyes, and stays where it is until you have got to the end.'),
        ],
      },
    ],
    page: {
      hint: 'Tilt this page towards the window. There is a thread in it.',
      text: 'For years I thought that it did not care to be thanked. That is not it. A thank you is heavy, and somebody has to put it down gently. So I learned to go round. I would tell the stove that this was a lovely bit of work. I would mention it to the cat. And over in the corner Threadle would get a little brighter, and lose count.',
    },
  },
};
