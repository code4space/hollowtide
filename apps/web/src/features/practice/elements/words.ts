import type { Element } from '@hollowtide/contracts'
import { BEATS, beatenBy, capital } from '../../../lib/elements'

export const listed = (elements: readonly Element[]) => elements.map(capital).join(' and ')
export const saidOf = (element: Element) => `${capital(element)} beats ${listed(BEATS[element])}. It fears ${listed(beatenBy(element))}.`
