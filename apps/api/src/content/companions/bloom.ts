import { say, tell } from '../cast.js';
import type { Companion } from '../companions.js';

export const BLOOM: Record<string, Companion> = {
  thimbloom: {
    nature: 'shy', food: 'nut', gift: 'ribbon', loves: 'pet', dislikes: 'play', home: 'lanternmire',
    acts: {
      pet: 'One place on it is soft. It turns that side towards you, and looks very hard at something else.',
      feed: 'It eats half, wraps the other half in a leaf, and puts that in your pocket for later.',
      play: 'It plays at a walk. It wins, because everybody else has fallen over something.',
      talk: 'It listens with its back to you. You have learned that this is the side that listens.',
      rest: 'It sits down near you. Then a little nearer. Neither of you has noticed anything.',
      gift: 'It smooths out the wrapping and saves it. It will look at the present later, when it is alone.',
      practise: 'It knocks the target over, is sorry, stands it up again, and mends the hole.',
    },
    refuses: 'It has found a loose thread somewhere, and is suddenly very busy with it. Another day, perhaps.',
    talk: [
      'You talk to a bush for some time. Later you find out that it was just a bush.',
      'You talk to a bush for some time. This time it is the right one.',
      'It showed you the back of its mending today. Nobody is ever shown the knots.',
      'It crossed the whole room to get to you, with everybody looking, and forgot to mind.',
    ],
    emote: { name: 'Last Drop', text: 'Holds out a single drop of dew, and does not spill it.' },
    idle: { name: 'Loose Ends', text: 'Finds a bit of string, ties a small neat knot in it, and puts it away.' },
    greeting: { name: 'Out From Behind', text: 'Looks round the edge of something, sees that it is you, and comes all the way out.' },
    accessory: { name: 'Odd Sock Scarf', text: 'It used to be a sock, and the heel has been darned in the wrong colour.' },
    skin: { name: 'Nettie\'s Pincushion', text: 'Cream and cornflower blue, with a round red bead on the tip of every spine.' },
    voice: { name: 'Indoor Voice', text: 'So soft that people stop talking in order to hear it.' },
    errand: {
      title: 'Behind the Left Ear', need: { care: 'pet', target: 4 },
      text: 'It is asking you something, while looking at the ceiling. Pet it 4 times, in the right place, and do not say anything about it.',
      done: 'The fourth time, it forgets to look at the ceiling. It shuts its eyes, and all its flowers turn round to face you. You do not say anything about it.',
    },
    scenes: [
      {
        title: 'The Wrong Green', lines: [
          tell('There was a hole in your sleeve last night. This morning there is a patch. It is green. The coat is not green.'),
          tell('You say, to nobody in particular, that a bit of green is what this coat always needed.'),
          say('nettie', 'It did that to my good tablecloth, love. I have never used the other one since.'),
          tell('Something behind the door breathes out. By evening there is a patch on the other sleeve as well. There was no hole there.'),
        ],
      },
      {
        title: 'The Empty Shell', lines: [
          tell('It has been saving something up all week, and you are not to look.'),
          tell('Now it is bringing it to you across the yard, one slow step at a time. It is a nut shell, full to the very edge with dew.'),
          tell('Halfway there, a gull shouts. It jumps, and all of it is gone.'),
          tell('It does not hide. It stands there for a moment, and then it comes the rest of the way, and gives you the empty shell.'),
        ],
      },
    ],
    page: {
      hint: 'The corner of this page was torn off once. It has been sewn back on, with grass.',
      text: 'It cannot bear to see a thing thrown out. I used to think that this was about jars. Then I had a bad winter, and was no use to anybody, and every morning there was something beside my bed: darned, or rinsed, or kept from the night before. It had taken a look at me, and thought just what it thinks about a jar. There is plenty of good left in that.',
    },
  },
  sporrow: {
    nature: 'mischievous', food: 'root', gift: 'marble', loves: 'talk', dislikes: 'pet', home: 'lanternmire',
    acts: {
      pet: 'It lets you. It wants you to understand that this is a favour, and that it writes those down.',
      feed: 'It makes it clear that the food is terrible and the helping is an insult. The plate is empty.',
      play: 'It changes the rules twice. You seem to owe it a button, and cannot say since when.',
      talk: 'It lets you have your say. Then it has the last word, and the one after that, to be safe.',
      rest: 'It keeps watch while you nap. When you wake up your laces are tied, but to each other.',
      gift: 'It holds the present up to the light, names a price, and is offended to hear that it was free.',
      practise: 'One shake, one cloud, and the target has a cough. You did not know that a target could.',
    },
    refuses: 'It steps out of reach. Somebody this important is not patted. You may write to it.',
    talk: [
      'It called you something. You asked a fisherman what it meant, and he went red.',
      'It used your name today. It was in the middle of an insult, but it was your name.',
      'Somebody at the market said a word against you. They will be in bed until Friday.',
      'It had the last word all ready. Then it looked at you, and let you have it.',
    ],
    emote: { name: 'No Apology', text: 'Shakes its hat once, disappears in the dust, and comes out looking pleased.' },
    idle: { name: 'Words With the Hat', text: 'Turns left, turns right, and argues with its own hat about it.' },
    greeting: { name: 'Announced to All', text: 'Tells everyone in the room that you are here, and what is wrong with you.' },
    accessory: { name: 'Brass Monocle', text: 'It sees perfectly well without it, but nobody else has one.' },
    skin: { name: 'Night Market', text: 'Ink blue and violet, with spots on the cap that glow gold like little stalls.' },
    voice: { name: 'Enormous Voice', text: 'The one it has always believed it had.' },
    errand: {
      title: 'Feared on Five Islands', need: { memory: 'poisoned', target: 12 },
      text: 'It told the whole orchard that it is feared on five islands, and now they are coming to check. Poison 12 foes before they get here.',
      done: 'They come, and they look it up and down. You tell them that you have not had one quiet night since you met it. It is the kindest thing that anybody has ever said about it.',
    },
    scenes: [
      {
        title: 'Two Buttons', lines: [
          tell('Your top button is gone. So is the spoon. So, now that you look, is one of your laces.'),
          tell('It has the face of somebody who is every bit as shocked as you are.'),
          say('odd', 'Do not look at me. I only take the ones that are lost.'),
          tell('By evening everything is back: the lace, the spoon, the button. There are two buttons. One of them is a good deal nicer than yours was.'),
        ],
      },
      {
        title: 'One Dry Boot', lines: [
          tell('It is raining hard, and there is nowhere to go. It stands next to you and stares straight ahead.'),
          tell('Then the hat tilts. It is not much. It is enough to keep one of your boots dry.'),
          tell('You say thank you. It says something so rude that a gull gets up and leaves.'),
          tell('It does not move until the rain is over, and by then it is wet all down one side.'),
        ],
      },
    ],
    page: {
      hint: 'Several words on this page have been crossed out by somebody polite.',
      text: 'I wrote down everything it ever called me, and it filled two notebooks. Then I was ill for a week. It stood at the end of the bed and was civil, and I have never been so frightened. On the eighth day I got up. It looked at me for a while, and then it said something about my hair. I had to go and stand outside for a minute.',
    },
  },
  mangrave: {
    nature: 'protective', food: 'plum', gift: 'whistle', loves: 'play', dislikes: 'practise', home: 'lanternmire',
    acts: {
      pet: 'You lay a hand on the bark. Some time later there is a root behind you, very like an arm.',
      feed: 'It plants the snack. It is thinking of next year, and of you being hungry then.',
      play: 'You turn round, and it is a tree. You look away. You turn round, and the tree is much nearer.',
      talk: 'It has heard every story there is. It leans in for yours, in case you tell it differently.',
      rest: 'You sleep between two of its roots. It rains all night, everywhere but there.',
      gift: 'It hangs the present in its highest branch, so that the moon can have a look as well.',
      practise: 'It lifts one root. It thinks about it until dark. It puts it down, and the target is grateful.',
    },
    refuses: 'It will not hit anything younger than itself. It has looked round, and there is nothing older.',
    talk: [
      'It is very polite to you. It has taken you for your grandmother.',
      'It has worked out that you are not your grandmother. It seems happy to start again.',
      'It only ever walks when nobody is watching. Today it took a step, and you were.',
      'One leaf turns over to the silver side. You had not told it anything. It had told you.',
    ],
    emote: { name: 'Just a Tree', text: 'Stands perfectly still, one step to the left of where it was.' },
    idle: { name: 'Leaf by Leaf', text: 'A single leaf turns over, listens, and turns back.' },
    greeting: { name: 'Nearer Than Before', text: 'You look up, and it is a step closer, and seems to have nothing to say about that.' },
    accessory: { name: 'Paper Crown', text: 'Folded by a child, and it has not swayed in the wind since.' },
    skin: { name: 'Every Leaf Turned', text: 'Silver leaves over charcoal bark, and a pale blue flame in the lantern.' },
    voice: { name: 'Old Ship', text: 'The creak of a very large boat that is not worried.' },
    errand: {
      title: 'Not So Fast', need: { memory: 'long', target: 5 },
      text: 'Everybody fights in such a hurry. It would like to do it properly, with time to look round. Win 5 battles that reach round 8.',
      done: 'It thinks the matter over until the stars are out. Then it takes a step towards you, its second this year. People come out of their houses to look.',
    },
    scenes: [
      {
        title: 'Ninety-Nine, a Hundred', lines: [
          tell('Moth is counting to a hundred behind the boathouse, and you have found nowhere to hide.'),
          tell('Without a sound, a curtain of roots comes down all round you. One of them is just the right height to sit on.'),
          say('moth', 'That tree was not there at ninety. I will go and look somewhere else first, to be fair.'),
          tell('Above you all the leaves are trembling. There is no wind. It is trying as hard as it can not to laugh.'),
        ],
      },
      {
        title: 'By Lantern Light', lines: [
          tell('Long after midnight something creaks. The old lantern comes down out of the branches, on the end of a twig, until it is level with your face.'),
          tell('It looks at you by the light of it. It takes its time, the way you do with a thing that you mean to remember.'),
          tell('You wonder how many faces it has done this with. All of them are still in there, you think. It is not a tree that loses things.'),
          tell('The lantern goes up again. It hangs a little further to the left now, so that the light falls where you sleep.'),
        ],
      },
    ],
    page: {
      hint: 'Turn this page over. The other side is silver.',
      text: 'I asked if it minds, living so long, with everybody going. It took until spring to answer. Then it moved one root, and under it were a child\'s shoe, a blue cup, a pipe, and a bare patch, swept clean, about as wide as my two hands. So it does not mind. It makes room. I have not decided what to put there. It says that there is no hurry.',
    },
  },
  trumpetal: {
    nature: 'affectionate', food: 'nut', gift: 'posy', loves: 'pet', dislikes: 'practise', home: 'drybell',
    acts: {
      pet: 'You rub it behind the ear. It plays one long note, which gets lower and lower, until it has sat down.',
      feed: 'It announces the snack. It announces you, who brought it. By now the gulls know all about the snack.',
      play: 'You march round the yard. There are only two of you, so each of you has to be several people.',
      talk: 'You tell it something good, and the whole harbour knows. You tell it something sad, and it plays that very low, for you.',
      rest: 'It lies down beside you and snores in tune. People stop outside the window, and some of them take off their hats.',
      gift: 'It plays you out, so that it can play you in again with the present. These things are worth doing properly.',
      practise: 'It plays the target in, with full honours. After that it does not feel right to hit it.',
    },
    refuses: 'It has looked at the scales. Nobody ever danced to a scale. It goes off to find somebody to welcome.',
    talk: [
      'It played you in. It plays everybody in. It was very nice, all the same.',
      'There is an extra bit in your tune now, just before the end. It sounds like somebody putting a kettle on.',
      'It played you in this morning, when you had only been out for milk. It seemed to have been worried.',
      'It did not play when you came in. It put its trunk round you, and that was the tune.',
    ],
    emote: { name: 'And Now, You', text: 'Blows three notes, sweeps its trunk towards you, and leads the applause.' },
    idle: { name: 'Bee in the Bell', text: 'Tips its trunk up, lets a bee out, and tells it how sorry it is.' },
    greeting: { name: 'Played In', text: 'Is at the gate before you are, with its chest full of air and one foot tapping.' },
    accessory: { name: 'Bandleader\'s Plume', text: 'White, and nearly as long as your arm. It nods on the beat, and also between the beats.' },
    skin: { name: 'Winter Parade', text: 'Snow white and holly red, wrapped up warm, because the band plays outdoors.' },
    voice: { name: 'Two Streets Away', text: 'Small and golden, like a band that is just about to come round the corner.' },
    errand: {
      title: 'Six Kilns, No Band', need: { visit: 'kiln', target: 1 },
      text: 'It has found out that there are people on Kiln Atoll who work all night and have never had a parade. Not one. It has not slept since. Take it there.',
      done: 'It goes down Furnace Row with six apprentices behind it, then nineteen cats, and at the back a very large man, tapping two spoons together as softly as he can. "What is it for?" somebody shouts. It is for Tuesday.',
    },
    scenes: [
      {
        title: 'Over the Wall', lines: [
          tell('You are late home, and would sooner that nobody knew. You come in over the wall, with your boots in your hand.'),
          tell('It is asleep beside the gate. You go past it on your toes. You are nearly at the door.'),
          tell('It opens its eyes. It is so glad to see you. It takes a very deep breath.'),
          say('isolde', 'I am seventy. I was asleep. Somebody had better be getting married.'),
          tell('You get the whole fanfare, in your socks, in the dark, while the windows light up one after another all along the street.'),
        ],
      },
      {
        title: 'The One Who Was Left Out', lines: [
          tell('You lie awake. It has played in everybody, from the Warden to the whelks. There is something wrong with that, and you cannot think what.'),
          tell('In the morning you are at the gate before it is, with a reed whistle and the lid of a saucepan. You have practised. It has not helped.'),
          tell('It comes round the corner, sees you standing there all ready, and steps to one side at once, to let whoever it is go by.'),
          tell('There is nobody else. You play it in. You miss most of the notes. It does not know where to put its feet.'),
        ],
      },
    ],
    page: {
      hint: 'Stand up straight before you turn over. Somebody is about to play.',
      text: 'I came back to that harbour after ten years with no coat, no money, and a name that I was not proud of. I meant to slip through before it got light. Trumpetal was on the pier. It had never seen me in its life. It played me in as if I had won something, and all the windows opened. I have been trying to deserve it ever since.',
    },
  },
  glasshush: {
    nature: 'sleepy', food: 'mint', gift: 'posy', loves: 'talk', dislikes: 'play', home: 'vane',
    acts: {
      pet: 'Your hand leaves a warm patch on the glass. It takes all afternoon to fade, and nobody wipes it off.',
      feed: 'It has made a start on the snack. So far the snack does not seem to have noticed.',
      play: 'The game is to see who can keep still the longest. You lose. You lose again. It asks when the game begins.',
      talk: 'You talk, and the glass mists over. When it clears, the cloud in there is one shade lighter.',
      rest: 'You sit down and look in. There is a bench in the garden. You have the feeling that you have sat on it.',
      gift: 'It sets your present down close to the glass, so that it can be seen from the little bench.',
      practise: 'It advances on the target. You go and have lunch. When you come back, they are really quite close.',
    },
    refuses: 'It has pulled in its horns. Nobody plays catch near the globe. Nobody even says "catch".',
    talk: [
      'It has noticed you. You will be able to tell by about noon.',
      'It was on its way over to you all morning. You had thought that it was only standing there.',
      'You told it something sad. In the evening the frost had drawn one flower, on your side of the glass.',
      'There is a cup on the little bench in the garden. It was not there before. It looks very like yours.',
    ],
    emote: { name: 'Any Moment Now', text: 'Holds perfectly still, until everybody has looked up.' },
    idle: { name: 'Half an Inch', text: 'Sets out for somewhere, thinks better of the speed, and goes slower.' },
    greeting: { name: 'Set Out Early', text: 'Is halfway to the door. It started while you were still on the ferry.' },
    accessory: { name: 'Cork Stopper', text: 'From a very good bottle. It keeps the winter in, or the draught out. Nobody has liked to pull it and see.' },
    skin: { name: 'Midsummer Globe', text: 'Apricot shell, a garden of sunflowers, and fireflies in the glass where the snow should be.' },
    voice: { name: 'Snow on a Roof', text: 'So soft that you hear the quiet all round it first.' },
    errand: {
      title: 'A Minute of Snow', need: { memory: 'long', target: 4 },
      text: 'It has been about to snow in there for longer than anybody knows. It would like to see that happen, once, and it will not be hurried. Win 4 battles that reach round 8.',
      done: 'It comes at dusk, when you have both stopped looking. One flake, and then the whole garden, without a sound, for about a minute. Then it is only about to snow again, and it lets out its breath.',
    },
    scenes: [
      {
        title: 'Ten Past Four', lines: [
          tell('It is crossing the road. A cart has stopped to let it by, and there are two more carts behind that one, and a goat.'),
          say('orla', 'One hour and fifty minutes. I have measured it. Going round takes four. I notice that nobody is going round.'),
          tell('Somebody sits down on the wall. Somebody else has bread. Two men who have not spoken since the spring are sharing a knife for the cheese.'),
          tell('At ten past four the road is clear. Nobody moves. After a while one of them asks if it would mind going back.'),
        ],
      },
      {
        title: 'The First Time It Ran', lines: [
          tell('Somebody shouts. A cart has come loose at the top of the slope, and you are standing in the way, looking at something else.'),
          tell('It runs. It has never run, and it is bad at it. Behind the glass the bench goes over, and the tree, and the whole sky comes down.'),
          tell('There is a crash, and then no sound at all. It is between you and the wheel, with its eyes shut.'),
          tell('In there it is a blizzard. You put both arms round the glass, and hold it steady, until the last flake has found somewhere to lie.'),
          tell('It looks at the white garden for a long time, and then at you. It would do that again, it seems to think. But not soon.'),
        ],
      },
    ],
    page: {
      hint: 'Turn over slowly. There is something asleep under this page.',
      text: 'I met it on the path when I was a girl, in a great hurry to be somewhere. I met it again on my wedding day, a little further up. I took my daughter to see it. Last week I climbed the path with a stick, and at last we were going at the same speed. Glasshush looked round at me. I believe it had been waiting for me to catch up.',
    },
  },
  tortock: {
    nature: 'sleepy', food: 'plum', gift: 'whistle', loves: 'rest', dislikes: 'practise', home: 'stillwater',
    acts: {
      pet: 'It takes it a while to notice. Then it closes its eyes, and you can hear it tick more slowly.',
      feed: 'It chews every bite for one minute exactly. You find that you have nothing else to do, and that it is nice.',
      play: 'You roll the ball to it. It will roll it back, there is no doubt about that. It is going to be a long summer.',
      talk: 'It says nothing until you have finished, and then waits, in case that was not all. It was not all.',
      rest: 'It shows you the warm end of the wall. It has kept the place beside it free since this morning.',
      gift: 'It puts it behind the little door, shuts it, and opens it again at once to see if it is still there.',
      practise: 'It looks at the course, and at the sun, and says that it did this very well yesterday.',
    },
    refuses: 'It has drawn in its head. The small door opens, a card comes out that says "Back Soon", and the door shuts.',
    talk: [
      'It tells you what time it is. You had not asked, and there was no hurry, but now you know that as well.',
      'It says that people always want to go back to the big days. It would go back to a Wednesday. It does not say which.',
      'It lets you look behind the little door for as long as it takes to strike once. Somebody is laughing in there. It is you.',
      'It says that it has never moved its hands for its own sake. It had one try in mind. Then you came round the corner, and it did not need to.',
    ],
    emote: { name: 'On the Dot', text: 'The little door opens, a leaf pops out where the cuckoo should be, bows, and goes in again.' },
    idle: { name: 'Long Second', text: 'Lifts one foot, thinks better of it, and puts it back down in the same place.' },
    greeting: { name: 'Right on Time', text: 'It is already there and has been for a while, and nods at you as if you were exactly punctual.' },
    accessory: { name: 'Second Hand', text: 'A thin brass one, worn behind the ear like a pencil. It is very fond of the joke.' },
    skin: { name: 'Late October', text: 'Copper leaves on dark bark, a low gold light in the clock face, and one leaf that never quite falls.' },
    voice: { name: 'Hall Clock', text: 'A slow wooden tick, and under it something that is nearly a purr.' },
    errand: {
      title: 'Nothing in Particular', need: { care: 'rest', target: 5 },
      text: 'It collects moments that nobody else wants, because nothing happened in them. It is running short. Sit down with somebody, five times, and do not do anything.',
      done: 'It has put all five behind the little door, and written the labels: "nothing", "nothing, with wind", "nothing much", "nothing, both asleep", and "nothing, again please".',
    },
    scenes: [
      {
        title: 'The Pot Is Just Hot', lines: [
          tell('It has laid the table on the pier. There are three cups. You had only just thought of tea.'),
          say('halden', 'It does that. I have given up being surprised. I am saving myself the time.'),
          tell('It pushes one cup half an inch to the left. A gull comes over, and something lands exactly where the cup was.'),
          say('halden', 'There, you see? Forty years I looked at the big wave. Nobody told me one could begin with a cup.'),
        ],
      },
      {
        title: 'Once More, Please', lines: [
          tell('It has been a good day. Nothing went wrong, and nobody was missing. The sun is nearly down.'),
          tell('It looks at the hands on its shell, and at you. It could do it. It would only be an afternoon.'),
          tell('You both think about it. The first lamp goes on in the harbour, and somebody calls that supper is ready.'),
          tell('It opens the little door, holds it open until the light has got in, and shuts it carefully. Then it goes on ahead, at its own pace, towards tomorrow.'),
        ],
      },
    ],
    page: {
      hint: 'This page is dated tomorrow.',
      text: 'I wanted to have my life again, all of it, from the pier onwards. I asked it. It moved one hand, and there I was, a minute earlier, asking. It did this eleven times. It is a patient animal. At the twelfth I said: very well, what is there to eat? And it was so pleased. A Tortock cannot give you back what is over. It can only see to it that you do not miss the next one.',
    },
  },
};
