import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { CreatureImage } from './CreatureImage'

const props = { sprite: 'brinepup', name: 'Brinepup', element: 'tide' } as const
const picture = () => screen.getByRole('img') as HTMLImageElement
const file = () => new URL(picture().src).pathname

it('wears its skin, and says nothing when there is none', () => {
  render(<CreatureImage {...props} look={{ skin: true, accessory: false, voice: false }} />)
  expect(file()).toContain('/brinepup/skin/')
  fireEvent.error(picture())
  expect(file()).toMatch(/\/brinepup\/[a-z]+\.png$/)
  fireEvent.error(picture())
  expect(picture().className).toBe('creature-fallback')
})

it('puts what it wears over its body', () => {
  render(<CreatureImage {...props} look={{ skin: false, accessory: true, voice: false }} />)
  expect(file()).toContain('/brinepup/wear/')
  expect(picture().style.background).toContain('/creatures/brinepup/')
  fireEvent.error(picture())
  expect(file()).not.toContain('wear')
  expect(picture().style.background).toBe('')
})

it('lets no two pictures breathe in step', () => {
  render(<>{['a', 'b', 'c'].map((seed) => <CreatureImage key={seed} {...props} alive={{ seed, nature: 'curious' }} />)}</>)
  const starts = screen.getAllByRole('img').map(({ style }) => style.getPropertyValue('--breath-start'))
  expect(new Set(starts).size).toBe(3)
})
