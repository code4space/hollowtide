import { hex, type RGB } from '../../kit/color.ts'
import type { LampInks } from '../kit/built.ts'
import { spread, tones, type Ramp } from '../kit/color.ts'

export interface Hour {
  sky: Ramp; water: Ramp
  wave: Ramp; foam: Ramp
  mist: RGB; haze: number
  clouds: Ramp; land: Ramp; stone: Ramp; wood: Ramp
  lamp: LampInks
  light: RGB; shade: RGB; ink: RGB
}

export const DUSK: Hour = {
  sky: spread(18, '#0b0f2c', '#141a45', '#262663', '#47397f', '#7d4f95', '#bf6a92', '#ef9489', '#ffcd96'),
  water: spread(11, '#e89a8f', '#a8668f', '#6b4a87', '#43407c', '#2b356c', '#1b2656', '#121a40'),
  wave: spread(11, '#1b2458', '#243a78', '#2f5c96', '#4588ad', '#6fbcbd', '#b4e4cd', '#f0f8dc'),
  foam: tones('#8a7cb6', '#d49cbd', '#ffd8c9', '#fff6e4'),
  mist: hex('#c9779a'), haze: 0.5,
  clouds: tones('#43357a', '#74488b', '#bb688f', '#f0958c', '#ffc79a'),
  land: tones('#3d3672', '#4f427f', '#67508d', '#8a6397'),
  stone: spread(7, '#17173c', '#24244f', '#353260', '#4a4270', '#655680', '#89708f', '#b4939c'),
  wood: spread(8, '#120f2b', '#1f1836', '#312545', '#463352', '#5f465f', '#7f5e6b', '#a97f79', '#d4a78c'),
  lamp: { iron: hex('#171231'), glass: hex('#ffb24f'), core: hex('#fff6c9') },
  light: hex('#ffb98f'), shade: hex('#14143a'), ink: hex('#0d0b22'),
}

// The first hour, before anybody is awake
export const DAWN: Hour = {
  sky: spread(18, '#5a7fc0', '#7d9dd0', '#a8b8dc', '#d3c7dc', '#f3cfca', '#fddcb8', '#fff0c6'),
  water: spread(11, '#fdf0cc', '#f0d6c0', '#c9c3cb', '#93b3cc', '#639fc2', '#4286b1', '#2f6e9c'),
  wave: spread(11, '#4f86b8', '#6a9fc9', '#8ab8d6', '#aacfe0', '#cfe6e4', '#f6f4dc', '#fffbea'),
  foam: tones('#c6cfe2', '#ecdfe0', '#fff2dc', '#fffdf2'),
  mist: hex('#f2d6cd'), haze: 0.62,
  clouds: tones('#b9a5c9', '#dcb7c8', '#f6ccc0', '#ffe2be', '#fff4d6'),
  land: tones('#8f9fc4', '#a4aecb', '#bdbdd0', '#d9cbd0'),
  stone: spread(7, '#4c4a72', '#666187', '#857d9a', '#a89da9', '#cbbcb5', '#ead9c2', '#fff0d2'),
  wood: spread(8, '#3a2a40', '#54394a', '#734e52', '#946759', '#b58465', '#d3a57a', '#ecc897', '#ffe8bb'),
  lamp: { iron: hex('#3a2f4d'), glass: hex('#ffd98a'), core: hex('#fffbe0') },
  light: hex('#fff1c0'), shade: hex('#5a5488'), ink: hex('#33284a'),
}
