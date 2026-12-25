import { hex } from '../kit/color.ts'
import type { LampInks } from './kit/built.ts'
import { spread, tones } from './kit/color.ts'
import type { BellTowerInks } from './kit/landmarks.ts'

const wood = spread(6, '#4d2f40', '#6e4448', '#925e52', '#b88062', '#d8a67c', '#f0cd9f')
const LAMP: LampInks = { iron: hex('#191a30'), glass: hex('#ffb24f'), core: hex('#fff6c9') }

export const DRYBELL = {
  sand: spread(7, '#c99a66', '#d9ae78', '#e7c48d', '#efd29e', '#f5deaf', '#fae8c2'),
  wood,
  grey: spread(6, '#5c4358', '#7b5a66', '#9d7772', '#be987f', '#dcbb95', '#f0d9b2'),
  bush: spread(5, '#1f5f5c', '#2f8264', '#4fa567', '#86c46b', '#c5de84'),
  shell: tones('#b98d64', '#b7a79a', '#d5c9b4', '#f6ecd6'),
  tower: {
    stone: spread(7, '#6f5f86', '#8f7f98', '#b6a6a8', '#d8c9b8', '#efe3c9', '#fcf5de'), roof: spread(5, '#8f3a4c', '#b94c4d', '#dd6a53', '#f2905f', '#fcbd80'),
    bronze: spread(6, '#4a3140', '#7a4f3f', '#ad7a45', '#d9a854', '#f6d987'), wood, hole: hex('#3d3150'),
  } satisfies BellTowerInks,
  shade: hex('#8a6a7c'),
}

export const LANTERNMIRE = {
  bark: spread(6, '#131b2e', '#1f2c3e', '#31434f', '#4b6263', '#738a79', '#a4b190'),
  leaf: spread(6, '#0f2632', '#15393f', '#20544c', '#357457', '#5f9a62', '#9bc275'),
  moss: spread(6, '#1d3a45', '#264c50', '#315e59', '#3f6f61', '#54836a', '#739d76'),
  wood: spread(6, '#221f35', '#3a3042', '#584850', '#7a6660', '#a08b76', '#c6b48f'),
  water: spread(5, '#2a6a66', '#1c4d54', '#143a47', '#0f2b3a', '#0b1f2d'),
  cap: spread(5, '#4a2a63', '#6f3d86', '#9a59a8', '#c584c4', '#ecbfdc'),
  lily: spread(5, '#1d5148', '#2f7557', '#4f9a62', '#86bf73', '#c3dc8c'),
  petal: spread(4, '#8a4a9c', '#c37fc0', '#efb8dc', '#fff0f2'),
  lamp: LAMP, amber: hex('#ff9d3c'), mist: hex('#8fc4a8'), ink: hex('#0b1626'),
}

export const KILN = {
  brick: spread(7, '#3a1a33', '#5f2838', '#8c3c3b', '#b85a40', '#dc8350', '#f6b67a'),
  ash: spread(7, '#4f323f', '#5f3d45', '#70494b', '#805652', '#91655a', '#a47765'),
  fire: spread(6, '#8a1f2e', '#d63f2b', '#ff7a2c', '#ffb53f', '#ffe680', '#fffbe0'),
  glass: spread(6, '#12495c', '#1f7a80', '#3fae9c', '#82d9b4', '#cdf5d2', '#fbfff0'),
  rose: spread(6, '#6a1f4f', '#a8345f', '#e05f74', '#ff9d94', '#ffd3c0', '#fff6e8'),
  rock: spread(6, '#21142b', '#341d35', '#4c2b3e', '#6b3f49', '#8f5b56', '#b98069'),
  wood: spread(6, '#2f1a2e', '#4d2a36', '#73433f', '#9c624a', '#c68c5f', '#e9bc85'),
  smoke: tones('#3a1d3f', '#56294a', '#7a3a50', '#a55153', '#d3754f'),
  iron: hex('#2a1a30'), ember: hex('#ff6a2c'), ink: hex('#1f1026'),
}

export const VANE = {
  stone: spread(7, '#4a4f86', '#6469a0', '#8387b6', '#a5a6c8', '#c7c4d8', '#e9e2e4'),
  turf: spread(6, '#2f6a78', '#3f8a84', '#5fab8c', '#90c896', '#c3dfa6', '#eef3c4'),
  grass: spread(7, '#6fae96', '#83bd9c', '#97caa2', '#abd6aa', '#bfe0b4', '#d2eac0'),
  wall: spread(6, '#7f7aa8', '#a7a0c0', '#ccc4d2', '#e9e1e0', '#fbf6ea'),
  copper: spread(6, '#2a4a63', '#356f7c', '#4a9a92', '#7cc4ac', '#bfe6c8', '#eefadf'),
  gold: spread(5, '#7a4a52', '#b87a4c', '#eab04f', '#ffdc7a', '#fff6c4'),
  wood: spread(6, '#44345a', '#64496a', '#8a6673', '#b08a80', '#d3b295', '#f0d9b5'),
  cloth: spread(5, '#a86a86', '#d88f8c', '#f5bd9c', '#fde2bd', '#fffbe6'),
  cloud: tones('#a3addb', '#bfc8ea', '#dcdff3', '#f4eff5', '#fffaf4'),
  window: hex('#3a4a80'), ink: hex('#2f3266'),
}

export const STILLWATER = {
  wall: spread(11, '#101a48', '#16306a', '#1c4c86', '#24709c', '#38989f', '#76c8b8', '#c6f0d4'),
  foam: tones('#5fa8c0', '#a3d8d8', '#dcf5e6', '#ffffff'),
  stone: spread(7, '#262a5c', '#363b72', '#4c5288', '#686f9f', '#8c92b8', '#b7bbd2'),
  flag: spread(7, '#3a4478', '#465286', '#536293', '#62739f', '#7386ab', '#879ab7'),
  brass: spread(6, '#3d2546', '#6b4048', '#a56b48', '#d99e50', '#f9d57c', '#fff6cc'),
  wood: spread(6, '#231d42', '#3a2c50', '#59425c', '#7f6169', '#aa8a7e', '#d4b89a'),
  sand: spread(6, '#4a4a80', '#5c5e90', '#72769f', '#8b91ae', '#a8adbe'),
  gold: hex('#ffd98a'), ink: hex('#12143a'), hole: hex('#1a1d4a'),
}
