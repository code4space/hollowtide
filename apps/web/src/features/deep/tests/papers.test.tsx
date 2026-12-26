import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dream } from '../place/Papers'
import { makeSleeper } from './deepView'

const INKEEPER = { name: 'Inkeeper', sprite: 'inkeeper' }
const NOBODY = { name: null, sprite: null }

describe('the dream of a Sleeper', () => {
  it.each([
    ['never settled', { ...NOBODY, joined: false }, 'Something stayed awake', 'Settle Harrowhull once and it will want to come with you.'],
    ['never settled, but one of the kind is there', { ...NOBODY, joined: true }, 'Something stayed awake', 'Settle Harrowhull once and they will get on at once.'],
    ['settled', { ...INKEEPER, joined: true }, 'Inkeeper', 'Inkeeper came up with you, and has no plans to go back.'],
    ['settled, but gone again', { ...INKEEPER, joined: false }, 'Inkeeper', 'Inkeeper came up with you once.'],
  ])('has its own words when it was %s', (_when, familiar, title, words) => {
    render(<Dream sleeper={makeSleeper({ familiar })} />)
    expect(screen.getByRole('heading').textContent).toBe(title)
    const { textContent } = screen.getByTestId('dream')
    expect(textContent).toContain(words)
    expect(textContent).not.toMatch(/null|undefined/)
  })
})
