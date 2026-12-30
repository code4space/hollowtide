import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Balances } from '@hollowtide/contracts'
import { resourceIcon } from '../lib/art'
import { Purse } from './Purse'

const none = { plum: 0, kelp: 0, nut: 0, root: 0, mint: 0, ribbon: 0, marble: 0, whistle: 0, pebble: 0, posy: 0, amber: 0, notes: 0, log: 0, memoir: 0 }
const balances: Balances = { ...none, draw: 0, reed: 1, shell: 0, pearl: 0, moon: 0, dust: 5, shard: 0, bell: 2, wick: 0, glass: 0, feather: 0, drop: 0 }
const shown = () => screen.getAllByRole('listitem').map((item) => item.getAttribute('data-testid'))

describe('Purse', () => {
  it('keeps to the list it is given', () => {
    render(<Purse balances={balances} show={['dust', 'shard']} />)
    expect(shown()).toEqual(['balance-dust', 'balance-shard'])
  })

  it('adds owned keepsakes on request, never empty ones', () => {
    render(<Purse balances={balances} show={['dust', 'wick']} keepsakes />)
    expect(shown()).toEqual(['balance-dust', 'balance-bell'])
    expect(screen.getByAltText('Bell Shard').getAttribute('src')).toBe('/icons/keepsake/bell.png')
  })
})

it('finds the folder of every kind of resource', () => {
  expect([resourceIcon('moon'), resourceIcon('dust'), resourceIcon('drop')]).toEqual(['/icons/charm/moon.png', '/icons/resource/dust.png', '/icons/keepsake/drop.png'])
})
