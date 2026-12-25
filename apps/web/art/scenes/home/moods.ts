import { hex, type RGB } from '../../kit/color.ts'
import { spread, tones, type Ramp } from '../kit/color.ts'
import type { LampInks, WindowInks } from '../kit/built.ts'

export const HOURS = ['night', 'dawn', 'day', 'dusk'] as const
export type Hour = (typeof HOURS)[number]

// What falls on things at each time: share of light, then shadow colour
export const AIR: Record<Hour, { light: readonly [number, number, number]; ambient: readonly [number, number, number] }> = {
  night: { light: [0.3, 0.4, 0.62], ambient: [10, 12, 36] },
  dawn: { light: [0.9, 0.76, 0.76], ambient: [16, 12, 34] },
  day: { light: [1, 1, 1], ambient: [0, 0, 0] },
  dusk: { light: [0.72, 0.5, 0.56], ambient: [16, 12, 44] },
}

const MATERIALS = {
  flag: spread(9, '#7d7391', '#978aa0', '#b0a2ae', '#c6b8b8', '#d9ccc2', '#e9dfcd', '#f6eedb'),
  joint: tones('#6a5f80', '#857994'),
  deck: spread(8, '#5b3a45', '#7a5050', '#99695a', '#b58467', '#cd9f79', '#e3bc90'),
  wood: spread(7, '#432b3c', '#65424a', '#8a5b52', '#ad795f', '#cf9d76', '#edcb9b'),
  pale: spread(6, '#6d5a66', '#8f7a7d', '#b19d94', '#cfbfad', '#e8dcc6', '#f8f0dc'),
  stone: spread(7, '#5a5474', '#736b88', '#8f859a', '#aca1aa', '#c8bdb8', '#e3dac8'),
  weed: spread(5, '#274f4c', '#2f6a55', '#48875a', '#74a663', '#a9c777'),
  bush: spread(5, '#235a55', '#2f7657', '#47935a', '#6fb060', '#a6cf70'),
  reed: spread(6, '#2f5a4a', '#4a7a4c', '#74984f', '#a5b560', '#d6cf83', '#f2e6ac'),
  hill: spread(6, '#3c7a5e', '#4d9062', '#68a866', '#8bbf6d', '#b2d47c'),
  sand: spread(6, '#c29466', '#d4aa78', '#e3c08c', '#eed19f', '#f6e0b4', '#fcecc8'),
  pebble: tones('#a67d56', '#a29484', '#c8bba9', '#ece3cf'),
  coral: spread(6, '#7d2f45', '#a5434b', '#cb5c50', '#e57e5a', '#f7a574', '#ffcf9d'),
  teal: spread(6, '#1f4a63', '#2a6780', '#3a8596', '#5ba5a9', '#8ec7bd', '#c5e5d3'),
  cream: spread(6, '#a08f92', '#c4b3a8', '#e0d1bd', '#f0e5cd', '#faf3df', '#fffcf0'),
  gold: spread(5, '#8a5a3a', '#bd8540', '#e6b24d', '#f9d674', '#fff0b2'),
  plum: spread(5, '#3d2a55', '#5b3d70', '#7f5a8c', '#a581a8', '#cfb0c4'),
  iron: spread(5, '#241f38', '#38324f', '#544e6c', '#7c7690', '#aaa6b6'),
  net: spread(5, '#3f5a50', '#5b7a62', '#7f9c74', '#a9bd8b', '#d2dcab'),
  wallA: spread(6, '#8c7f9f', '#b3a5b2', '#d4c8c4', '#ece2d2', '#faf3e2', '#fffdf2'),
  wallB: spread(6, '#4a7393', '#5f92ab', '#7fb2bf', '#a3cdd0', '#c6e2dc', '#e4f3ea'),
  wallC: spread(6, '#9c4b5c', '#c06262', '#de8069', '#f0a17a', '#fac197', '#ffdfba'),
  wallD: spread(6, '#a87a5c', '#cb9d68', '#e6bf77', '#f5d88d', '#fdeaaa', '#fff6cd'),
  roofA: spread(6, '#7a3049', '#a0434c', '#c5594d', '#e07655', '#f49a6a', '#ffc392'),
  roofB: spread(6, '#28476b', '#365f85', '#4b7e9f', '#6b9eb8', '#96c0cc', '#c9e2dd'),
  skin: tones('#a8674f', '#d3946c', '#f0bd90'),
  coat: spread(5, '#26405f', '#33587c', '#467a99', '#6b9fb0', '#a5c8c4'),
} satisfies Record<string, Ramp>

type Material = keyof typeof MATERIALS

interface Own {
  // Fifteen steps, so the engine can blend moods
  sky: Ramp; sea: Ramp; glint: RGB; clouds: Ramp; streaks: Ramp
  wave: Ramp; foam: Ramp; far: Ramp; mist: RGB; waveHaze: number
  window: WindowInks; dark: WindowInks; lamp: LampInks
  ink: RGB; shade: RGB; rim: RGB; star: RGB; orb: Ramp; smoke: Ramp
}

const PANE: Record<'lit' | 'day' | 'unlit', WindowInks> = {
  lit: { frame: hex('#2b1f45'), pane: hex('#ffae4c'), bright: hex('#fff0a8') },
  day: { frame: hex('#fdf6e4'), pane: hex('#3f668e'), bright: hex('#7fb4d0') },
  unlit: { frame: hex('#231f49'), pane: hex('#232a58'), bright: hex('#3f5088') },
}
const LAMPS: Record<'on' | 'off', LampInks> = {
  on: { iron: hex('#1a1636'), glass: hex('#ffb24f'), core: hex('#fff6c9') },
  off: { iron: hex('#3b3552'), glass: hex('#e9d6a4'), core: hex('#fff7dc') },
}

const OWN: Record<Hour, Own> = {
  day: {
    sky: spread(15, '#2f86d2', '#4a9fe0', '#6fbbec', '#99d3f1', '#c2e6ee', '#e6f1e2', '#fdf0cf'),
    sea: spread(6, '#a5dbe4', '#74c5d9', '#4aa9ce', '#338dbd', '#2873a6', '#235f90'),
    glint: hex('#ffffff'),
    clouds: spread(6, '#a3c6e4', '#bfdaee', '#dcebf4', '#f3f6f1', '#fffdf2'), streaks: tones('#cfe5f1', '#e6f1f3', '#f8f8ee', '#fffef6'),
    wave: spread(11, '#4d8fc4', '#66a5d2', '#80badd', '#9bcfe4', '#bce2e8', '#e2f4ec', '#fbfff4'),
    foam: tones('#b7d8ec', '#dcedf4', '#f7fbf4', '#ffffff'), far: tones('#8bb8d8', '#9fc8e0', '#bcdce8'), mist: hex('#cfe9ec'), waveHaze: 0.5,
    window: PANE.day, dark: PANE.day, lamp: LAMPS.off,
    ink: hex('#3a2c4c'), shade: hex('#6b5a86'), rim: hex('#fff6d8'), star: hex('#c2e6ee'), orb: tones('#ffe9a8', '#fff6cf', '#fffdf0'), smoke: tones('#c9cfdc', '#e2e4e8', '#f6f4ee'),
  },
  dawn: {
    sky: spread(15, '#46558f', '#6c6ca6', '#9c84b4', '#cf9db4', '#efb8a8', '#fbd6ae', '#fff0c8'),
    sea: spread(6, '#f0c6b4', '#c9a4b6', '#9a8bb2', '#7078a4', '#546693', '#45567f'),
    glint: hex('#fff3d8'),
    clouds: tones('#8a7cae', '#b18fb4', '#d8a5b0', '#f3c2ac', '#fcdcb8', '#fff3d6'), streaks: tones('#b492b8', '#e0a8ac', '#f9c9a8', '#ffeac4'),
    wave: spread(11, '#53659c', '#6b80b0', '#88a0c2', '#a9bccd', '#cfd2d4', '#f2e2d0', '#fff6e4'),
    foam: tones('#b7a6c6', '#e2bfc6', '#fbdfd0', '#fff8ea'), far: tones('#776f9e', '#8d80aa', '#ac96b4'), mist: hex('#eec0b0'), waveHaze: 0.44,
    window: PANE.lit, dark: PANE.unlit, lamp: LAMPS.on,
    ink: hex('#2c2347'), shade: hex('#4a3f74'), rim: hex('#ffdcae'), star: hex('#c9b4d0'), orb: tones('#ffc48e', '#ffe2ae', '#fff6dc'), smoke: tones('#a890b4', '#cbaabb', '#e8c8c0'),
  },
  dusk: {
    sky: spread(15, '#141a45', '#232860', '#403479', '#6f4690', '#a75c93', '#d9778a', '#f79a7c', '#ffce8a'),
    sea: spread(6, '#d98a92', '#a06a9a', '#6b5394', '#46457f', '#303668', '#232a57'),
    glint: hex('#ffd9a0'),
    clouds: tones('#4c3a7c', '#7d4d8c', '#b8648f', '#e5828a', '#fba888', '#ffd49c'), streaks: tones('#6d4788', '#b4618f', '#f08b86', '#ffc48e'),
    wave: spread(11, '#262a68', '#30457f', '#3d629b', '#5388ae', '#7fb8bd', '#bfe2cc', '#f6f6dc'),
    foam: tones('#8c7fb5', '#d79fbb', '#ffd9c9', '#fff4e0'), far: tones('#3f3773', '#4f4381', '#6a5290'), mist: hex('#d98296'), waveHaze: 0.34,
    window: PANE.lit, dark: PANE.unlit, lamp: LAMPS.on,
    ink: hex('#171335'), shade: hex('#1f1b4c'), rim: hex('#ffb98f'), star: hex('#d8c8ea'), orb: tones('#ff9c5c', '#ffc873', '#fff0b4'), smoke: tones('#5d4a86', '#8a6098', '#bd7f9e'),
  },
  night: {
    sky: spread(15, '#070a24', '#0b1233', '#111d47', '#1a2d5e', '#274575', '#3b648b', '#5b8a9e'),
    sea: spread(6, '#4f7f98', '#345f86', '#22456f', '#17305a', '#102248', '#0c1a3a'),
    glint: hex('#cfeee6'),
    clouds: tones('#111b43', '#1a2a57', '#26406c', '#385a80', '#547d96', '#83a9b0'), streaks: tones('#1a2a57', '#2a466f', '#446a88', '#7199a6'),
    wave: spread(11, '#0f1a49', '#172b61', '#22447a', '#326a92', '#4f9aa8', '#92d2c2', '#e0f8e2'),
    foam: tones('#4a6c9c', '#86b2c4', '#c8e8de', '#f6fff0'), far: tones('#141f4b', '#1c2c5a', '#2b426e'), mist: hex('#35608a'), waveHaze: 0.2,
    window: PANE.lit, dark: PANE.unlit, lamp: LAMPS.on,
    ink: hex('#0b0c26'), shade: hex('#0b0f30'), rim: hex('#86b4c8'), star: hex('#f4f6e4'), orb: tones('#a9c4d8', '#e4ecd8', '#fffbe8'), smoke: tones('#2a3a66', '#41567e', '#637a96'),
  },
}

export type Mood = Own & Record<Material, Ramp> & { hour: Hour; night: boolean }

const dress = (color: RGB, hour: Hour): RGB => {
  const { light, ambient } = AIR[hour]
  return color.map((c, i) => Math.min(255, Math.round(c * light[i]! + ambient[i]!))) as RGB
}

export const MOODS = Object.fromEntries(HOURS.map((hour) => {
  const dressed = Object.fromEntries(Object.entries(MATERIALS).map(([name, ramp]) => [name, ramp.map((color) => dress(color, hour))])) as unknown as Record<Material, Ramp>
  return [hour, { ...dressed, ...OWN[hour], hour, night: hour !== 'day' } satisfies Mood]
})) as Record<Hour, Mood>
