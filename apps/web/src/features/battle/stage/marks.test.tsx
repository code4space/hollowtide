import type { ConditionId, UnitView } from '@hollowtide/contracts'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeUnit } from '../../../test/fixtures'
import { SightSheet } from '../sheets/SightSheet'
import { Marks } from './Marks'
import { marksOf } from './unitMarks'

const condition = (id: ConditionId, more: Partial<UnitView['conditions'][number]> = {}) => ({ id, name: id, description: `About ${id}`, turns: 0, good: true, ...more })
const holding = (...conditions: UnitView['conditions']) => makeUnit('hero', 0, { conditions })

describe('a condition that holds something', () => {
  it('shows how many, and says of what', () => {
    render(<Marks unit={holding(condition('tune', { name: 'Tune', stock: 3 }))} />)
    expect(screen.getByRole('img', { name: 'Tune, 3 notes' })).toBeTruthy()
    expect(screen.getByText('3').className).toBe('mark-held')
    expect(document.querySelector('[role="tooltip"]')!.textContent).toBe('Tune (3 notes)About tune')
  })

  it('keeps one apart from many, and things apart from turns', () => {
    const held = marksOf(holding(condition('clover', { stock: 1 }), condition('battery', { stock: 30 }), condition('regen', { turns: 2 })))
    expect(held.map(({ held, turns }) => [held?.words, turns])).toEqual([['1 clover', undefined], ['30 Momentum', undefined], [undefined, 2]])
  })

  it('leaves amounts of HP to the text', () => {
    expect(marksOf(holding(condition('threads', { stock: 240 })))[0]!.held).toBeUndefined()
  })

  it('is told in the details of a creature too', () => {
    render(<SightSheet unit={holding(condition('rise', { name: 'Risen', stock: 2 }))} onClose={() => {}} />)
    expect(screen.getByRole('list', { name: 'Conditions' }).textContent).toBe('Risen, 2 rises: About rise')
  })
})
