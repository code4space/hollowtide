import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Bar } from './Bar'
import { Button } from './Button'
import { Modal } from './Modal'
import { SegmentedControl } from './SegmentedControl'
import { TabPanel, Tabs } from './Tabs'
import { toast } from './toast'
import { Toasts } from './Toasts'

afterEach(() => vi.useRealTimers())

describe('Tabs', () => {
  const ITEMS = [{ id: 'a', label: 'Today', badge: 2, badgeLabel: 'ready' }, { id: 'b', label: 'Week' }, { id: 'c', label: 'Log' }] as const
  function Pages() {
    const [open, setOpen] = useState<'a' | 'b' | 'c'>('a')
    return <><Tabs name="t" label="Pages" items={ITEMS} open={open} onOpen={setOpen} /><TabPanel name="t" open={open}>Page {open}</TabPanel></>
  }
  const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key })

  it('has one tab stop and walks around with arrows', () => {
    render(<Pages />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
    tabs[0]!.focus()
    press('ArrowLeft')
    expect(document.activeElement).toBe(tabs[2])
    press('Home')
    press('ArrowRight')
    expect(screen.getByRole('tabpanel', { name: 'Week' }).textContent).toBe('Page b')
  })

  it('speaks the badge', () => {
    render(<Pages />)
    expect(screen.getByRole('tab', { name: /Today.*2.*ready/ })).toBeTruthy()
  })
})

it('chooses one segment', () => {
  const onChange = vi.fn()
  render(<SegmentedControl label="Speed" options={[{ value: 'slow', label: 'Slow' }, { value: 'fast', label: 'Fast' }]} value="slow" onChange={onChange} />)
  fireEvent.click(screen.getByRole('radio', { name: 'Fast' }))
  expect(onChange).toHaveBeenCalledWith('fast')
})

describe('Bar', () => {
  it.each([
    [90, 'var(--c-hp)', 'false'],
    [40, 'var(--c-hp-mid)', 'false'],
    [20, 'var(--c-hp-low)', 'true'],
    [0, 'var(--c-hp-low)', 'false'],
  ])('shows %i percent health in its colour', (value, color, low) => {
    render(<Bar kind="hp" label="HP" value={value} max={100} />)
    const bar = screen.getByRole('meter', { name: 'HP' })
    expect([bar.querySelector<HTMLElement>('.bar-fill')!.style.background, bar.dataset.low]).toEqual([color, low])
  })
})

it('names the key of a button for assistive tools only once', () => {
  render(<Button hint="r">Again</Button>)
  expect(screen.getByRole('button', { name: 'Again' }).getAttribute('aria-keyshortcuts')).toBe('r')
})

describe('Modal', () => {
  it('starts at the wanted control, closes on the backdrop and returns the focus', () => {
    const onClose = vi.fn()
    const Page = ({ open }: { open: boolean }) => <><button>Opener</button>{open && <Modal title="Sheet" onClose={onClose}><button data-focus-first>Yes</button></Modal>}</>
    const { rerender } = render(<Page open={false} />)
    screen.getByText('Opener').focus()
    rerender(<Page open />)
    expect(document.activeElement?.textContent).toBe('Yes')
    fireEvent.click(screen.getByText('Yes'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(document.querySelector('dialog')!)
    expect(onClose).toHaveBeenCalledTimes(1)
    rerender(<Page open={false} />)
    expect(document.activeElement?.textContent).toBe('Opener')
  })
})

it('shows a toast once and lets it go', () => {
  vi.useFakeTimers()
  render(<Toasts />)
  act(() => { toast('Saved'); toast('Saved') })
  expect(screen.getAllByText('Saved')).toHaveLength(1)
  act(() => vi.advanceTimersByTime(5000))
  expect(screen.queryByText('Saved')).toBeNull()
})
