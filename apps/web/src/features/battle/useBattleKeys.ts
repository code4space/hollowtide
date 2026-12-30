import { useAppDispatch, useAppSelector } from '../../app/store'
import { useBack, useShortcuts } from '../../input'
import { settingsChanged } from '../settings/settingsSlice'
import { neighbour } from './deck/deckState'
import type { Deck } from './deck/useDeck'
import { SPEEDS } from './hud/speeds'

interface Options {
  deck: Deck
  onMenu: () => void
  onSight: (unitId: string) => void
}

// Every key of the battle screen
export function useBattleKeys({ deck, onMenu, onSight }: Options) {
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const dispatch = useAppDispatch()
  const { choose, confirm, steer, survey } = deck
  const [left, right] = [() => steer(-1), () => steer(1)]
  // Phones have two rows of cards
  const [up, down] = [() => deck.climb('up'), () => deck.climb('down')]

  useShortcuts({
    '1': { label: 'Attack', run: () => choose('attack', 'key') },
    '2': { label: 'Knack', run: () => choose('knack', 'key') },
    '3': { label: 'Element ability', run: () => choose('element', 'key') },
    '4': { label: 'Signature', run: () => choose('signature', 'key') },
    '5': { label: 'Guard', run: () => choose('guard', 'key') },
    f: { label: 'Ultimate', run: () => choose('ultimate', 'key') },
    ...(deck.calls.length > 0 && { c: { label: 'Your commands', run: () => choose('captain', 'key') } }),
    ...Object.fromEntries(deck.calls.map(({ id, key, name }) => [key, { label: `Command: ${name}`, run: () => choose(id, 'key') }])),
    q: { label: 'Look at the one before', run: () => survey(-1) },
    e: { label: 'Look at the next one', run: () => survey(1) },
    i: { label: 'Read all about it', run: () => onSight(deck.sight) },
    r: { label: 'Change the speed', run: () => dispatch(settingsChanged({ battleSpeed: neighbour(SPEEDS, speed, 1)! })) },
    p: { label: 'Battle menu', run: onMenu },
    ArrowLeft: left, a: left, ArrowRight: right, d: right,
    ArrowUp: up, w: up, ArrowDown: down, s: down,
    Enter: confirm, Space: confirm,
  }, { title: 'In battle' })

  useBack(() => {
    if (!deck.back()) onMenu()
  })
}
