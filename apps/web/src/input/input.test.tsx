import { screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Modal } from '../ui/Modal'
import { useBack, useShortcuts } from './index'
import { drawBoxes, Key, at, press, show } from './testing'

drawBoxes()

describe('confirming', () => {
  it('opens a link once with space and ignores a held key', async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    show(<a href="/x" data-testid="link" onClick={onClick}>Go</a>)
    screen.getByTestId('link').focus()
    press(' ')
    press(' ', { repeat: true })
    expect(press('Enter', { repeat: true })).toBe(false)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('going back', () => {
  const calls: string[] = []
  beforeEach(() => { calls.length = 0 })
  const Inner = ({ open = true }) => { useBack(open ? () => void calls.push('inner') : null); return null }
  const Outer = ({ children }: { children?: ReactNode }) => { useBack(() => void calls.push('outer')); return children }

  it('asks the innermost handler first', () => {
    show(<Outer><Inner /></Outer>)
    press('Escape')
    press('Backspace')
    expect(calls).toEqual(['inner', 'inner'])
  })

  it('skips a handler with nothing to do and presses the back button last', () => {
    show(<Outer><Inner open={false} /></Outer>, {})
    press('Escape')
    expect(calls).toEqual(['outer'])
  })

  it('presses the back button of the screen', () => {
    show(<Key id="nav-back" place="0 0" onClick={() => calls.push('button')} />)
    press('Backspace')
    press('Backspace', { repeat: true })
    expect(calls).toEqual(['button'])
  })

  it('closes the dialog before anything else and only edits in a field', () => {
    const onClose = vi.fn()
    show(<Outer><Modal title="Sheet" onClose={onClose}><input data-testid="name" /></Modal></Outer>)
    screen.getByTestId('name').focus()
    press('Backspace')
    expect(onClose).not.toHaveBeenCalled()
    press('Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(calls).toEqual([])
  })

  it('closes a sheet inside a sheet first', () => {
    const [onOuter, onInner] = [vi.fn(), vi.fn()]
    show(<Modal title="Plans" onClose={onOuter}><Outer /><Modal title="Tries" onClose={onInner}><button data-testid="again">Again</button></Modal></Modal>)
    screen.getByTestId('again').focus()
    press('Escape')
    expect([onInner.mock.calls.length, onOuter.mock.calls.length, calls]).toEqual([1, 0, []])
  })

  it('leaves a text field before it leaves the page', () => {
    show(<Outer><input data-testid="name" /></Outer>)
    screen.getByTestId('name').focus()
    press('Escape')
    expect([at(), calls.length]).toEqual([null, 0])
    press('Escape')
    expect(calls).toEqual(['outer'])
  })
})

describe('shortcuts', () => {
  const run = vi.fn()
  const Page = ({ children }: { children?: ReactNode }) => {
    useShortcuts({ b: { label: 'Open the bag', run }, 1: run }, { title: 'Battle' })
    return children
  }
  beforeEach(() => { run.mockClear() })

  it('runs them outside of text fields and dialogs only', () => {
    show(<Page><input data-testid="name" /></Page>)
    press('B')
    press('1')
    expect(run).toHaveBeenCalledTimes(2)
    screen.getByTestId('name').focus()
    press('b')
    expect(run).toHaveBeenCalledTimes(2)
  })

  it('opens the keys sheet from a select, never from a text field', () => {
    show(<><input data-testid="name" /><select data-testid="s" /></>)
    screen.getByTestId('name').focus()
    press('?')
    expect(screen.queryByTestId('keys-sheet')).toBeNull()
    screen.getByTestId('s').focus()
    press('?')
    expect(screen.getByTestId('keys-sheet')).toBeTruthy()
  })

  it('lists the named ones on the keys sheet, which closes again', () => {
    show(<Page />)
    press('?')
    const sheet = screen.getByTestId('keys-sheet')
    expect(sheet.textContent).toContain('Battle')
    expect(sheet.textContent).toContain('Open the bag')
    press('b')
    expect(run).not.toHaveBeenCalled()
    press('Escape')
    expect(screen.queryByTestId('keys-sheet')).toBeNull()
  })
})
