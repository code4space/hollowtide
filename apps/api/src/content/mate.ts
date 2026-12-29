import type { CommandId, Stance } from '@hollowtide/contracts';

export interface StanceDef { id: Stance; name: string; text: string; wardens: number }
export const STANCES: StanceDef[] = [
  { id: 'balanced', name: 'Keep steady', text: 'Strikes when it can, mends when it must', wardens: 0 },
  { id: 'aggressive', name: 'Press on', text: 'Fast and rough. Spends everything early', wardens: 0 },
  { id: 'defensive', name: 'Hold the line', text: 'Slow and careful. Keeps everybody on their feet', wardens: 0 },
  { id: 'boss', name: 'Mind the beast', text: 'For the great ones. Parts first, watches for signs, saves the big blows', wardens: 3 },
];
export const opensWith = ({ wardens }: StanceDef) => `Beat ${wardens} Wardens`;

// Why a fight stays with the player
export const BY_HAND = {
  drill: 'Practice is for you, not for me.',
  trial: 'This trial is between the two of you.',
  highStakes: 'Not with that much on the table. You take this one.',
  warden: 'Nobody has beaten this Warden yet. The first time is yours.',
  sleeper: 'We have never put it to sleep this deep. The first time is yours.',
  spire: 'We have never stood this high. Lead us up, and I will know the way next time.',
};

// What decided a move. About names a foe or a teammate, me is whoever acts
export type Reason =
  | 'ends' | 'fells' | 'breaks' | 'stops' | 'unleashes' | 'rallies' | 'reacts' | 'weakness' | 'plants' | 'strikes' | 'sweeps' | 'chips'
  | 'rescues' | 'mends' | 'cures' | 'covers' | 'draws' | 'readies' | 'lifts' | 'gathers' | 'softens' | 'guards' | 'waits'
  | 'part' | 'window' | 'holds' | 'tune' | 'leads'
  | CommandId;
// The voice of the first mate. Two in a row are never the same
export const NOTES: Record<Reason, string[]> = {
  ends: ['One more, and we are done here.', 'That is the last of it. Go, {me}.', 'Finish it, {me}.'],
  fells: ['{about} is nearly down. Finish it.', 'One foe less is one blow less. {about} first.', '{about} will not get up from this.'],
  breaks: ['One good knock, and {about} loses its footing.', 'Its Guard is thin. Break it, and it misses a turn.', '{about} is wobbling. Push.'],
  stops: ['Something big is coming. Break its Guard, now.', 'Not today. {me}, knock the wind out of it.', 'It is drawing breath. Hit it before it lets go.'],
  unleashes: ['The bar is full, and this is the moment. Everything, {me}.', 'Now, {me}. The big one.', 'I have been saving this. Let it go, {me}.'],
  rallies: ['The bar is full, and we need it. {me}, lift them up.', 'Time for the big one, for all of us.', 'All together now. {me}, do your best trick.'],
  reacts: ['{about} is ready for that. Set it off.', 'Look what {about} is carrying. This will spark something.', 'Those two do not mix well. Good for us.'],
  weakness: ['{about} cannot stand that. Again and again.', 'Right where it hurts, {me}.', 'That is the wrong element for {about}. Lovely.'],
  plants: ['Start it now, and it works for us later.', 'This one takes a while. Get it going on {about}.', 'Lay the ground first. The others will thank you.'],
  strikes: ['{about} is the one to watch. Hit it.', 'Keep at {about}, {me}.', 'Nothing clever. Just hit {about}, hard.'],
  sweeps: ['They stand close together. Hit them all.', 'One sweep, all of them.', 'No need to choose. Everybody gets some.'],
  chips: ['Keep knocking on its Guard. It gives.', 'Every knock counts. Wear {about} down.', 'Not much of a bruise, but its Guard is thinner.'],
  rescues: ['{about} will not last another blow. Quick, {me}.', '{about} is in trouble. Everything else can wait.', 'We lose {about} if we do nothing. So we do something.'],
  mends: ['Patch up {about} while there is time.', '{about} has taken enough. A little care.', 'Better now than too late. See to {about}.'],
  cures: ['Get that off {about} before it does more.', '{about} looks green. Clean that up.', 'That will only get worse. Wash it off {about}.'],
  covers: ['Something in front of {about}, please.', 'Shields up before it hurts, not after.', '{about} will want a wall there.'],
  draws: ['Let them look at {me}. That is what the thick skin is for.', 'Eyes over here, all of you.', '{me} can take it. The others cannot.'],
  readies: ['One breath now, and the next one lands twice as well.', 'Wind up first. Then hit.', 'Patience, {me}. Get ready.'],
  lifts: ['Give {about} a push. It pays back.', 'A little help goes a long way with {about}.', 'Make {about} stronger, and let it do the work.'],
  gathers: ['Something for everybody. It adds up.', 'Look after the whole lot of us, {me}.', 'A quiet moment. Use it well, {me}.'],
  softens: ['Take the edge off them before they swing.', 'Let them hit us with soft paws.', 'Tired foes hit like pillows.'],
  guards: ['Guard up. That one hits hard.', 'It is coming for {me}. Brace.', 'Dig in, {me}. We hit back after.'],
  waits: ['Nothing worth spending. Catch your breath, {me}.', 'Hold. A better moment is coming.', 'Rest a beat. The bar fills on its own.'],
  part: ['{about} first. Then the rest of it.', 'Take {about} away from it.', 'It hides behind {about}. So {about} goes.'],
  window: ['It is open. Now, with everything!', 'There. That is the moment we waited for.', 'Quick, before it closes up again!'],
  holds: ['Its hide is shut. Keep the big blows for later.', 'Only small knocks now. Save the rest.', 'Not yet. It would only laugh.'],
  tune: ['Something different this time. It is listening.', 'Never the same twice. It hates that.', 'Break the rhythm, {me}.'],
  leads: ['Guard, and the lightning walks on. Straight to its owner.', 'Let it pass over us. It knows where to go.', 'Stand still, {me}. That bolt is not for you.'],

  press: ['All at once now!', 'Everybody, push!', 'This is our turn. Make it count!'],
  brace: ['Heads down, all of you!', 'Close up! Shoulder to shoulder!', 'Hold fast, it is coming!'],
  mend: ['Breathe, {about}. You are still in this.', 'Take a moment, {about}. I count to three.', 'On your feet, {about}. Deep breaths.'],
  gap: ['There is a gap, {me}. Look low.', 'Aim for the seam, {me}!', 'Everything has a soft spot, {me}. That one.'],
  toll: ['Make some noise! Startle it!', 'Ring it right in its ear!', 'Bell! {about} hates the bell.'],
  notYet: ['Not yet, {about}. Up you get.', 'We leave nobody lying there. {about}, up!', 'You are not done, {about}. Come on.'],
  allHands: ['All hands on {about}!', 'Everybody, the same one: {about}!', 'Together, on {about}. Three, two, go!'],
  comeAbout: ['Come about! Quick, before they turn!', 'Our wind now. Everybody in line!', 'Turn her round, we go again!'],
  turnTide: ['Feel that? The tide is ours.', 'Take the water from under them!', 'Turn it round, now!'],
};
const EMPTY = 'them';
export function noteFor(reason: Reason, { me, about }: { me: string; about?: string | null }, nth: number): string {
  const lines = NOTES[reason];
  const line = lines[nth % lines.length]!.replaceAll('{me}', me).replaceAll('{about}', about ?? EMPTY);
  return line[0]!.toUpperCase() + line.slice(1);
}
