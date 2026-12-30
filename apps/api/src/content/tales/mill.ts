import type { ProgramId } from '@hollowtide/contracts';

// One line for whoever comes home
export interface MillTale { done: string[]; early: string[] }
export const MILL_TALES: Record<ProgramId, MillTale> = {
  wheel: {
    done: [
      'It walked all day without leaving the harbour, and has a great deal to tell you about the way.',
      'It found out that the third plank creaks, and now it steps on that one on purpose.',
      'Moth wiped the oil off it with a clean rag. There are no clean rags any more.',
      'Perrin came out to complain about the noise, sat down to do it properly, and nodded off.',
      'Nobody had ever told it how strong it was. The wheel did.',
      'It raced a gull along the wall, on the spot, and says that it won.',
      'The water in the harbour has been standing about for years. Today it went for a walk.',
      'It has brought back a splinter, and will not have it taken out just yet.',
      'It learned when to push and when to let go, which is more or less all there is.',
      'The wheel has a slight wobble. By the evening they both had it.',
      'There was nothing to grind, so it ground that, very finely.',
      'For a moment the wheel went round by itself. After that it only stayed to keep it company.',
    ],
    early: [
      'It comes at once. Behind it the wheel goes round twice more, to be polite.',
      'It had just got to the good part, which would have been round again.',
      'Moth is keeping its place warm, and going slowly round.',
      'It was quiet at last, says Perrin, and stands there, and does not seem to like it.',
      'It steps down, and for a while the harbour goes on turning.',
    ],
  },
  errands: {
    done: [
      'It took the rolls to the smith and the nails to the baker, and they have both made something of it.',
      'It carried one egg along the whole of the harbour, and by the end there were nine people walking with it.',
      'Five doors, five biscuits. It had not been asked to wait, but it felt that it should.',
      'One parcel had no name on it. It sat down beside that one, until the right person came by.',
      'It has returned an umbrella to a man who had been wet since spring.',
      'For a joke they sent it out for a left handed ladder. It found one.',
      'Perrin had it take a note to Moth, and Moth had it take one back. This went on until supper.',
      'It listened to everything about a bad knee, which was not on the list.',
      'It has learned to say "sign here, please" by standing very close.',
      'Nothing got broken that had not been a little broken before.',
      'It knows every door in the harbour now, and which of them like you to knock twice.',
      'The last letter took the longest. It had to be read out, and then it had to be read out again.',
    ],
    early: [
      'It comes back with half a list and a whole fish.',
      'It ran all the way, and has delivered one of the parcels to you.',
      'The rest can wait until tomorrow. It was mostly from Perrin, and mostly complaints.',
      'It had got as far as the second door, and they were just asking it in.',
      'Somewhere in the harbour a hand is still sticking out at a window, with a coin in it.',
    ],
  },
  songs: {
    done: [
      'The millstone began, very low, and by the third verse they had all remembered the words.',
      'Moth has written it down for you. There are eight pages, and seven of them say "mmm".',
      'There is one line that only its own kind can hear. It was a long line, and it cried a little.',
      'One of the songs is so old that it is mostly breathing.',
      'All its life it has been humming a tune that never quite worked. It turns out to be the second voice.',
      'Far out on the flat water something joined in with the chorus. Nobody has mentioned it.',
      'It sang the one about the tide, and the wheel moved, by itself, a hand\'s breadth.',
      'Perrin stood outside the whole night in order to complain, and somehow did not get round to it.',
      'Every family has a song for finding one another in the fog. It tried that one, just to see, and was answered.',
      'It has no voice left at all, and has never looked so pleased.',
      'It sang with its eyes shut. When it opened them, the others had all moved a little closer.',
      'It came home humming what its great grandmother used to sing to the weather.',
    ],
    early: [
      'It hums the rest of it on the way home, as far as it knows it.',
      'It came out in the middle of a line. In there they are still holding the note for it.',
      'It broke off, and the whole mill went quiet, to hear why.',
      'It was coming in beautifully, says Moth, now and then.',
      'They have only done the nine short verses. The long one was next.',
    ],
  },
};
export const READ_LINES: string[] = [
  'You read it the part with the storm twice, because for the first one it had been under the table.',
  'It looked at the pictures. There were none. It looked at them for a long time.',
  'It did not believe a word about the whale, and had you read that bit again.',
  'At the last line it got up and looked out at the door, to see if they were home yet.',
  'It knows now what to do if the mast goes. You have no mast. It has been round to check.',
  'There was a jam stain in the middle of the page. It liked the captain a good deal better after that.',
  'You did all the voices. It would like more of the cook.',
  'Halfway down it laid itself across the page, so that the story could not go on without it.',
  'The writing breaks off in the middle of a sentence. You sat there together until you had finished it.',
  'It wanted to know if the brave one had always been brave. You turned back. On the first page he was seasick.',
  'It has bitten off a corner, which is how it marks the place.',
  'It said nothing for the rest of the evening. Then it asked who had looked after the ship\'s cat.',
];
