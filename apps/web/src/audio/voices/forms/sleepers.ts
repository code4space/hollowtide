import { bubble, creak, ding, growl, gurgle, hum, moo, puff, sigh, throb, whoosh, yawn } from '../kinds.ts'
import type { Family, Voice } from '../voice.ts'

// Nobody sleeps through this one
const harrowhull: Voice = {
  pitch: 58, wave: 'saw', throat: 380, under: ['square', -12, 0.5], dull: 2600, bottom: 34, room: 0.4, pace: 0.62, bits: 7, loud: 2,
  sounds: {
    g: growl({ length: 0.7, glide: [-3, 2, 1, -5], flutter: [19, 0.8, 0.3] }), m: moo({ length: 0.9, glide: [-7, 0, 2, -6], breath: 0.25 }),
    c: creak({ length: 0.45, glide: [12, 17, 10], wave: 'pulse', flutter: [21, 0.95, 0.4], loud: 0.5 }), t: throb({ length: 0.22 }), b: gurgle({ length: 0.5, glide: [5, 9, 0] }),
    y: yawn({ length: 1 }), s: sigh({ length: 0.8, glide: [2, -6] }),
  },
  idle: ['g/c', 't t - m,', 'b - s,'],
  happy: 'g+3 g+5/c m+7',
  curious: 'c - g+5~',
  sleepy: 'y - s~',
  attack: "t' g+4'/c",
  skill: "c/m g+3' m+7~'",
  hurt: "c+4' g+8;'",
  faint: 'm+4~ s,',
  grow: "g g+4 m+9~'",
}

// Mostly it says nothing, and that is the trouble
const fugurnace: Voice = {
  pitch: 66, wave: 'pulse', throat: 720, under: ['sine', -12, 0.6], dull: 3400, bottom: 34, room: 0.35, pace: 0.7, loud: 2,
  sounds: {
    w: whoosh({ length: 0.55 }), h: hum({ length: 0.7, glide: [0, 2, 5], wobble: [9, 0.8], mouth: [0.5, 1.1] }),
    f: moo({ length: 0.45, glide: [3, 0, -7], flutter: [31, 0.95, 0.5], breath: 0.4 }), p: bubble({ length: 0.12, glide: [-12, 7] }),
    o: moo({ length: 0.7, glide: [-5, 4, 2, -9], mouth: [0.3, 1.7, 1.5, 0.3], breath: 0.3 }), d: ding({ length: 0.5 }), t: throb({ length: 0.2 }),
    s: sigh({ length: 1, glide: [5, -9], breath: 0.8 }), u: puff({ length: 0.12 }), y: yawn({ length: 0.9 }),
  },
  idle: ['w h+3', 'p - p+4 h,', 't h+5/d+36, u'],
  happy: 'h+7 p+12 p+16 p+19',
  curious: 'u - h+9~',
  sleepy: 'y - s~',
  attack: "w o+4'",
  skill: "w h+2 h+7' f+5'",
  hurt: "f+7' p+14",
  faint: 'h-5~ u - u,',
  grow: "w h h+5 o+9~'",
}

// None of them has a second voice, nobody is ever that close to them
export const SLEEPERS: Family[] = [{ forms: { harrowhull, fugurnace } }]
