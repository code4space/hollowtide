import type { StoryLine } from '@hollowtide/contracts';

export const PEOPLE = {
  juno: 'Juno Sable', perrin: 'Perrin, ferry keeper', isolde: 'Isolde Brack, Warden of Drybell', nettie: 'Nettie Sallow, Warden of Lanternmire',
  tobin: 'Tobin Ashgrove, Warden of Kiln Atoll', orla: 'Orla Quill, Warden of the Vane Stacks', halden: 'Halden Sable, Tidewright', moth: 'Moth', odd: 'Oddment',
} as const;
export type PersonId = keyof typeof PEOPLE;

export const say = (who: PersonId, text: string): StoryLine => ({ speaker: PEOPLE[who], portrait: who, text });
export const tell = (text: string): StoryLine => ({ speaker: null, portrait: null, text });
