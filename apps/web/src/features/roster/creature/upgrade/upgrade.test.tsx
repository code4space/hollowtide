import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { player } from '../../../../test/fixtures'
import { abilityAt } from '../../testing'
import { costsOf, isShort } from './costs'
import { between, countsIn, gainOf } from './gain'
import { PayButton } from './PayButton'
import { shapeOf, spokenRank } from './ranks'

const mastery = { family: 1, rank: 1 as const, echoes: 1 }

describe('before and after', () => {
  it('finds the number in a text', () => {
    expect(countsIn('150%')).toEqual([{ value: 150, before: '', after: '%', decimals: 0 }])
    expect(countsIn('none')).toEqual([])
  })
  it('says the difference, and New where there was nothing', () => {
    expect(gainOf({ from: '150%', to: '170%' })).toBe('+20%')
    expect(gainOf({ from: '20', to: '25' })).toBe('+5')
    expect(gainOf({ from: '3 turns', to: '2 turns' })).toBe('\u22121')
    expect(gainOf({ from: 'None', to: '5%' })).toBe('New')
    expect(gainOf({ from: 'none', to: 'yes' })).toBe('New')
    expect(gainOf({ from: '5%', to: '5%' })).toBeNull()
    expect(gainOf({ from: '2 x 120%', to: '2 x 130%' })).toBe('+10%')
    expect(gainOf({ from: '3 x 90%', to: '4 x 90%' })).toBe('+1')
    // Longer, but it was there before
    expect(gainOf({ from: 'until its next turn', to: '1 turn' })).toBeNull()
  })
  it('rolls from one to the other and ends exactly there', () => {
    expect(between('150%', '170%', 0.5)).toBe('160%')
    expect(between('1.5', '2', 0.5)).toBe('1.8')
    expect(between('150%', '170%', 1)).toBe('170%')
    expect(between('2 x 120%', '2 x 130%', 0.5)).toBe('2 x 125%')
    expect(between('None', '5%', 0.4)).toBe('None')
  })
})

describe('what a rank costs', () => {
  it('counts what is missing of each coin', () => {
    const costs = costsOf({ dust: 40, echoes: 2 }, { ...player.balances, dust: 100 }, mastery)
    expect(costs.map(({ coin, missing }) => [coin, missing])).toEqual([['dust', 0], ['echoes', 1]])
    expect(isShort(costs)).toBe(true)
  })
  it('asks for nothing it does not need, and never doubts an unknown purse', () => {
    const costs = costsOf({ dust: 40, echoes: 0 }, undefined, mastery)
    expect(costs).toHaveLength(1)
    expect(isShort(costs)).toBe(false)
  })
})

describe('the pips of a rank', () => {
  it('shapes the ranks where something opens', () => {
    const { rungs } = abilityAt(2)
    expect([1, 2, 3, 4, 5].map((rank) => shapeOf(rank, rungs))).toEqual(['coin', 'coin', 'gem', 'coin', 'crown'])
  })
  it('says what is still ahead', () => {
    expect(spokenRank(3, 5, abilityAt(3).rungs)).toBe('Rank 3 of 5, rank 5 opens Bedrock')
    expect(spokenRank(5, 5, abilityAt(5).rungs)).toBe('Rank 5 of 5')
  })
})

describe('paying', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  const affordable = costsOf({ dust: 40 }, { ...player.balances, dust: 100 }, mastery)
  const press = (detail = 1) => act(async () => { fireEvent.click(screen.getByTestId('pay'), { detail }) })
  function show(costs = affordable) {
    const pay = vi.fn(() => Promise.resolve())
    render(<PayButton costs={costs} label="Raise" onPay={pay} testId="pay" />)
    return pay
  }

  it('never pays twice for a double press', async () => {
    const pay = show()
    await press()
    await press(2)
    await press()
    expect(pay).toHaveBeenCalledTimes(1)
  })
  it('takes the next press after a breath', async () => {
    const pay = show()
    await press()
    await act(async () => { vi.advanceTimersByTime(700) })
    await press()
    expect(pay).toHaveBeenCalledTimes(2)
  })
  it('does not let a held key press again', () => {
    show()
    expect(fireEvent.keyDown(screen.getByTestId('pay'), { key: 'Enter', repeat: true })).toBe(false)
    expect(fireEvent.keyDown(screen.getByTestId('pay'), { key: 'Enter' })).toBe(true)
  })
  it('stays reachable and spends nothing when there is too little', async () => {
    const pay = show(costsOf({ dust: 40 }, { ...player.balances, dust: 3 }, mastery))
    await press()
    expect(pay).not.toHaveBeenCalled()
    expect(screen.getByTestId('pay').textContent).toBe('Not enough yet')
    expect(screen.getByTestId('pay').getAttribute('aria-disabled')).toBe('true')
  })
})
