export type Passage = 'on' | 'back' | null

const stepsOf = (pathname: string) => pathname.split('/').filter(Boolean)
// Fights have an entrance of their own
const isFight = (pathname: string) => pathname === '/battle' || pathname === '/duel/battle'

export function passageBetween(from: string, to: string, popped: boolean): Passage {
  if (from === to || isFight(to)) return null
  if (isFight(from)) return 'back'
  if (from === '/login') return 'on'
  const [here, there] = [stepsOf(from), stepsOf(to)]
  if (here.length !== there.length) return there.length < here.length ? 'back' : 'on'
  // Pages of one book, nobody travels
  if (there.length > 1 && here[0] === there[0]) return null
  return popped ? 'back' : 'on'
}
