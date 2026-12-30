import type { Element } from '@hollowtide/contracts'

export interface Face { name: string; form: string; elements: readonly Element[] }
const face = (name: string, ...elements: Element[]): Face => ({ name, form: name.toLowerCase(), elements })

// Neighbours on the wheel have the most to do with each other
export const WHEEL: readonly Element[] = ['tide', 'ember', 'bloom', 'venom', 'gale', 'gloom', 'spark', 'lumen', 'stone', 'frost']

// One plain Familiar for every element
export const FACES: Record<Element, Face> = {
  tide: face('Brinepup', 'tide'), ember: face('Cinderkid', 'ember'), bloom: face('Thimbloom', 'bloom'), venom: face('Nudibrat', 'venom'), gale: face('Kitelet', 'gale'),
  gloom: face('Mopewing', 'gloom'), spark: face('Hopfuse', 'spark'), lumen: face('Lampinch', 'lumen'), stone: face('Cairnlet', 'stone'), frost: face('Yaklet', 'frost'),
}
// Two elements make it interesting
export const PAIRS: readonly Face[] = [
  face('Snuffox', 'ember', 'gloom'), face('Toadstork', 'bloom', 'venom'), face('Shiveryak', 'frost', 'stone'), face('Floeling', 'frost', 'tide'),
  face('Cragnaw', 'stone', 'ember'), face('Parasquall', 'gale', 'venom'), face('Trumpetal', 'bloom', 'spark'), face('Medusong', 'tide', 'lumen'),
]
