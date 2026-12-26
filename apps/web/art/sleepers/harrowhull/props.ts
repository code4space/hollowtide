import { spread, tones } from '../../scenes/kit/color.ts'
import { Layer } from '../../scenes/kit/layer.ts'

const [IRON_DARK, IRON, IRON_LIGHT, IRON_SHINE] = tones('#2b3252', '#5b6690', '#8f9cc4', '#d4dcf4')
const EDGE = tones('#0f0c22')[0]!

// One link from the front, one from the side, repeats downwards
function chain() {
  const layer = new Layer(9, 16)
  const inks = { k: EDGE, d: IRON_DARK!, m: IRON!, l: IRON_LIGHT!, s: IRON_SHINE! }
  layer.sprite([
    '..kkkkk..', '.kslllmk.', 'kslkkkmdk', 'klk...kdk', 'klk...kdk', 'klk...kdk', 'klmkkkmdk', '.kmmmddk.',
    '..kkkkk..', '...ksk...', '...klk...', '...klk...', '...kmk...', '...kmk...', '...kdk...', '...kdk...',
  ], inks, 0, 0)
  return layer
}

const [, WOOD_DARK, WOOD, WOOD_LIGHT, WOOD_SHINE] = spread(5, '#2a1a24', '#a8794f', '#e0b27c')
const PLANKS = [
  ['kkkkkkkkkkkkkkkkkkkk..', 'kslllllsllllllllslllk.', 'kllmmlllllmmmllllllmlk', '.kmmmmmmmmmmmmmdmmmmmk', '..kkkkkkkkkkkkkkkkkkkk'],
  ['..kk............', '.kslkk..........', 'kllllmkk........', '.kmmllllkk......', '..kkmmmlllkk....', '....kkmmmllmkk..', '......kkmmmmlmk.', '........kkmmmdk.', '..........kkkk..'],
  ['kkkkkkkkkkkk', 'ksllmlllslmk', 'klmmlllllmdk', 'kmmmmmddmmdk', 'kkkkkkkkkkkk'],
]
// Three pieces of deck side by side, each in a cell of 24 by 10
function planks() {
  const layer = new Layer(72, 10)
  const inks = { k: EDGE, d: WOOD_DARK!, m: WOOD!, l: WOOD_LIGHT!, s: WOOD_SHINE! }
  PLANKS.forEach((rows, i) => layer.sprite(rows, inks, i * 24 + Math.floor((24 - rows[0]!.length) / 2), Math.floor((10 - rows.length) / 2)))
  return layer
}

export const PROP_PICTURES: Record<string, () => Layer> = { chain, planks }
