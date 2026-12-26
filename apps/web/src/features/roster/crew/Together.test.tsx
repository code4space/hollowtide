import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { TeamReport } from '@hollowtide/contracts'
import { makeReport } from '../../../test/fixtures'
import { Together } from './Together'

function show(report: Partial<TeamReport> | null, size = 3) {
  const onSeek = vi.fn()
  render(<Together size={size} report={report ? makeReport(report) : undefined} failed={report === null} onSeek={onSeek} />)
  return onSeek
}

describe('what a team does together', () => {
  it('shows the bonuses and bonds the server found for this team', () => {
    show({
      bonuses: ['Kindred: attack +8%'],
      bonds: [
        { id: 'flashpoint', kind: 'reaction', icon: 'flashpoint', name: 'Flashpoint', from: ['Toad'], to: ['Ram', 'Kid'], status: 'poison' },
        { id: 'marked-c1', kind: 'gain', icon: 'marked', name: 'Night Hunter', from: ['Toad'], to: ['Toad'], status: 'marked' },
        { id: 'kilnHeat', kind: 'weather', icon: 'kilnHeat', name: 'Kiln Heat', from: ['Ram'], to: [], status: null },
      ],
    })
    expect(screen.getByTestId('team-bonuses').textContent).toBe('Kindredattack +8%')
    expect(within(screen.getByTestId('bonds')).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'FlashpointToad poisons foes, Ram or Kid sets it off.', 'Night HunterToad marks foes and gains from it alone.', 'Kiln HeatRam brings it.',
    ])
  })

  it('names the element that is missing, and looks for it', () => {
    const onSeek = show({ gap: { reaction: 'Shatter', icon: 'shatter', status: 'chill', from: 'Wisp', element: 'stone' } })
    expect(screen.getByTestId('bond-gap').textContent).toBe('Wisp chills foes. Someone with stone would set off Shatter.')
    fireEvent.click(screen.getByTestId('bond-gap'))
    expect(onSeek).toHaveBeenCalledWith('stone')
  })

  it('warns of what hurts more than one', () => {
    show({ fears: [{ element: 'frost', names: ['Toad', 'Ram'] }, { element: 'gloom', names: ['Kid'] }] })
    const [shared, single] = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(shared!.dataset.shared).toBe('true')
    expect(shared!.textContent).toContain('hurts Toad and Ram')
    expect(single!.dataset.shared).toBe('false')
  })

  it('never calls a team unremarkable when the server did not answer', () => {
    show(null)
    expect(screen.getByText(/Could not check/)).toBeTruthy()
    expect(screen.queryByText(/Nothing special/)).toBeNull()
  })

  it('has nothing to tell about one alone', () => {
    show({}, 1)
    expect(screen.getByText('Two or more can help each other.')).toBeTruthy()
    expect(screen.queryByText(/Nothing special/)).toBeNull()
  })
})
