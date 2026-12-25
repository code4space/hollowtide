import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { FactView } from '@hollowtide/contracts'
import { partsOf } from './factParts'
import { Facts } from './Facts'

const FACTS: FactView[] = [
  { icon: 'damage', text: '135% damage, one foe' },
  { icon: 'debuff', text: 'Marked, target, 2 turns: Takes 25% more damage from hits' },
  { icon: 'heal', text: 'Restores 7% HP, weakest teammate' },
]
const lines = () => screen.getAllByRole('listitem').map(({ textContent }) => textContent)

describe('facts', () => {
  it('splits a name from its reach and its meaning', () => {
    expect(partsOf(FACTS[1]!.text)).toEqual({ head: 'Marked', reach: ', target, 2 turns', note: ': Takes 25% more damage from hits' })
    expect(partsOf('If nobody has fallen: Attack Up, whole team, 2 turns: Attack is 35% higher')).toEqual({ head: 'If nobody has fallen: Attack Up', reach: ', whole team, 2 turns', note: ': Attack is 35% higher' })
    expect(partsOf('Next hit: 85% harder')).toEqual({ head: 'Next hit: 85% harder', reach: '', note: '' })
    expect(partsOf('50% chance of shock, every foe')).toEqual({ head: '50% chance of shock', reach: ', every foe', note: '' })
  })

  it('shows every fact in full', () => {
    render(<Facts facts={FACTS} label="What Lance does" />)
    expect(screen.getByRole('list', { name: 'What Lance does' }).dataset.size).toBe('normal')
    expect(lines()).toEqual(FACTS.map(({ text }) => text))
  })

  it('keeps what it leaves out within reach', () => {
    render(<Facts facts={FACTS} brief limit={2} size="small" />)
    expect(lines()).toEqual(['135% damage, one foe', '+2 more'])
    expect(screen.getByText('+2 more').title).toContain('Takes 25% more')
  })

  it('is nothing without facts', () => {
    const { container } = render(<Facts facts={[]} />)
    expect(container.innerHTML).toBe('')
  })
})
