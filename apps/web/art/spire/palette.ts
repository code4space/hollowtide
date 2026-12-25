import { hex } from '../kit/color.ts'
import { spread, tones } from '../scenes/kit/color.ts'

// Inside, under lamp light
export const STONE = spread(8, '#33253f', '#4c3850', '#6b5163', '#8b6c74', '#ab8a86', '#cbab9c')
export const PLASTER = spread(6, '#6f5668', '#8c6f78', '#a98b88', '#c6a898', '#dcc3ab')
export const BOARDS = spread(6, '#2c1b30', '#4a2d3a', '#6d4643', '#93644f', '#b9865f')
export const WOOD = spread(6, '#2f1c30', '#51303c', '#794c44', '#a26c50', '#c99463', '#eac187')
export const BRASS = spread(6, '#4a2c3a', '#7d4d3a', '#b17c3f', '#dcaa50', '#f7dc8a', '#fff8d0')
export const IRON = spread(5, '#1d1a33', '#322f4e', '#4f4d6e', '#77789a', '#a9aec6')
export const PAPER = spread(4, '#a58a78', '#d3bb98', '#efdfb9', '#fdf6dd')
export const SLATE = tones('#1b2b36', '#24404a', '#315560')
export const CHALK = hex('#efe8dc')
export const CLOTHS = {
  red: spread(5, '#5a1a36', '#8e2a3e', '#c24845', '#e87a58', '#f8b480'),
  blue: spread(5, '#22315f', '#30548c', '#4b86b4', '#86bdd0', '#cbe8e2'),
  green: spread(5, '#1d3d44', '#2c6457', '#4f9267', '#8fbf7a', '#d3e2a0'),
  sand: spread(5, '#7b5a5a', '#a98470', '#d1ad86', '#ecd3a8', '#fbf0d2'),
  plum: spread(5, '#2e1c4a', '#4c2f6b', '#734a8c', '#a273ac', '#d6a9cb'),
}
export const LEAF = spread(5, '#183b40', '#276052', '#45895c', '#7fb468', '#c4da88')
export const ROPE = tones('#7c5846', '#b08a5e', '#dcbc84')
export const LAMP = { iron: hex('#1f1932'), glass: hex('#ffb24f'), core: hex('#fff6c9') }
// The same lamp gone out
export const COLD = { iron: hex('#1f1932'), glass: hex('#56608f'), core: hex('#7480ab') }
export const AMBER = hex('#ff9f45')
export const TEAL = hex('#3fd0c0')
export const INK = hex('#1a1230')
export const NIGHT = hex('#12153c')
export const MOONLIGHT = hex('#7f93da')

// Outside, light from the left
export const SHELL = {
  wet: spread(7, '#17293f', '#244355', '#38626a', '#5a8a82', '#8fb7a0', '#cfe3bf'),
  stone: spread(7, '#393560', '#544f7c', '#77709b', '#a09ab8', '#cdc5d0', '#f4ece2'),
  high: spread(7, '#22255a', '#393d7c', '#565ca2', '#8188c8', '#b6bde8', '#edf1ff'),
}
