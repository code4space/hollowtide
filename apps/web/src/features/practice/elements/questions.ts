import { beats, capital, effectOf, factorOf } from '../../../lib/elements'
import { FACES, PAIRS, WHEEL, type Face } from './faces'
import { listed } from './words'

export interface Question { foe: Face; options: readonly Face[] }
export const QUESTIONS = 5

export const elementsOf = ({ elements }: Face) => listed(elements)

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const left = [...list]
  return list.map(() => left.splice(Math.floor(random() * left.length), 1)[0]!)
}

// One right answer, and two that are not
function ask(foe: Face, random: () => number): Question {
  const all = shuffled(WHEEL.filter((element) => !foe.elements.includes(element)), random)
  const right = all.find((element) => effectOf(element, foe.elements) === 'weak')!
  const wrong = [
    ...all.filter((element) => effectOf(element, foe.elements) === 'resist').slice(0, 1),
    ...all.filter((element) => effectOf(element, foe.elements) === 'normal'),
  ].slice(0, 2)
  return { foe, options: shuffled([right, ...wrong], random).map((element) => FACES[element]) }
}

// Easy ones first
export function makeQuiz(random: () => number = Math.random): Question[] {
  const plain = shuffled(WHEEL, random).slice(0, 2).map((element) => FACES[element])
  return [...plain, ...shuffled(PAIRS, random).slice(0, QUESTIONS - plain.length)].map((foe) => ask(foe, random))
}

export const isRight = ({ foe }: Question, { elements: [element] }: Face) => effectOf(element!, foe.elements) === 'weak'

export function explain(question: Question, chosen: Face): string {
  const { foe, options } = question
  const element = chosen.elements[0]!
  const beaten = foe.elements.filter((other) => beats(element, other))
  if (isRight(question, chosen)) return `${capital(element)} beats ${listed(beaten)}.${factorOf(element, foe.elements) > 2 ? ' Both at once, even. That is more than double.' : ' Half as much again.'}`
  const better = options.find((option) => isRight(question, option))!.elements[0]!
  const hint = `${capital(better)} beats ${listed(foe.elements.filter((other) => beats(better, other)))}.`
  const stopped = foe.elements.filter((other) => beats(other, element))
  return stopped.length && effectOf(element, foe.elements) === 'resist' ? `${listed(stopped)} beats ${capital(element)}, so that only tickles. ${hint}` : `An honest hit, no more. ${hint}`
}
