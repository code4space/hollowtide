import { act, screen } from '@testing-library/react'
import { Link } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useOwnArrows } from './index'
import { drawBoxes, Key, at, press, show } from './testing'

drawBoxes()

describe('moving', () => {
  it('starts below the header, then follows arrows and WASD', () => {
    show(<><header><Key id="menu" place="0 0" /></header><Key id="a" place="0 100" /><Key id="b" place="100 100" /><Key id="c" place="100 200" /></>)
    press('ArrowDown')
    expect(at()).toBe('a')
    press('d')
    expect(at()).toBe('b')
    press('ArrowDown')
    expect(at()).toBe('c')
    press('w')
    press('a')
    expect(at()).toBe('a')
    expect(document.documentElement.dataset.input).toBe('keys')
  })

  it('starts at the wanted place', () => {
    show(<><Key id="a" place="0 100" /><div data-focus-first><Key id="b" place="100 100" /></div></>)
    press('s')
    expect(at()).toBe('b')
  })

  it('marks the wanted place on the first Enter, and leaves Space to scrolling', () => {
    show(<><Key id="a" place="0 100" /><div data-focus-first><Key id="b" place="100 100" /></div></>)
    expect(press(' ')).toBe(true)
    expect(at()).toBeNull()
    expect(press('Enter')).toBe(false)
    expect(at()).toBe('b')
  })

  it('leaves browser shortcuts and composing alone', () => {
    show(<><Key id="a" place="0 0" /><Key id="b" place="100 0" /></>)
    screen.getByTestId('a').focus()
    for (const held of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }]) press('ArrowRight', held)
    expect(at()).toBe('a')
  })

  it('never moves letters out of a text field, but lets up and down leave it', () => {
    show(<><input data-testid="name" data-at="0 0" defaultValue="Bri" /><Key id="b" place="0 100" /></>)
    screen.getByTestId('name').focus()
    for (const key of ['s', 'd', 'ArrowRight', 'Backspace']) expect(press(key)).toBe(true)
    expect(at()).toBe('name')
    press('ArrowDown')
    expect(at()).toBe('b')
  })

  it('keeps the arrows of a text area, a select and whoever asks for them', () => {
    show(<><textarea data-testid="t" data-at="0 0" /><select data-testid="s" data-at="0 50" /><div data-own-arrows><Key id="own" place="0 100" /></div><Key id="z" place="0 200" /></>)
    for (const id of ['t', 's', 'own']) {
      screen.getByTestId(id).focus()
      press('ArrowDown')
      expect(at()).toBe(id)
    }
  })

  it('keeps sideways steps out of the header and walks around a select', () => {
    show(<><header><Key id="menu" place="300 0" /></header><Key id="a" place="0 100" /><select data-testid="s" data-at="0 200" /><Key id="b" place="0 320" /></>)
    screen.getByTestId('a').focus()
    press('ArrowRight')
    expect(at()).toBe('a')
    press('ArrowDown')
    expect(at()).toBe('b')
  })

  it('meets a radio group as one wide stop', () => {
    show(<>
      <Key id="a" place="400 0" />
      <label data-at="0 100"><input type="radio" name="mode" data-testid="calm" defaultChecked /></label>
      <label data-at="400 100"><input type="radio" name="mode" data-testid="bold" /></label>
      <Key id="z" place="400 200" />
    </>)
    screen.getByTestId('a').focus()
    press('ArrowDown')
    expect(at()).toBe('calm')
    press('ArrowRight')
    expect(at()).toBe('bold')
    expect((screen.getByTestId('bold') as HTMLInputElement).checked).toBe(true)
    press('ArrowDown')
    expect(at()).toBe('z')
  })

  it('stays inside a focus scope', () => {
    show(<><div data-focus-scope><Key id="a" place="0 0" /></div><Key id="b" place="100 0" /></>)
    screen.getByTestId('a').focus()
    press('ArrowRight')
    expect(at()).toBe('a')
  })

  it('reads on in a long text, and leaves it sideways', () => {
    show(<><div data-reader><Key id="a" place="0 0" /><div data-testid="text" style={{ overflowY: 'auto' }} /></div><Key id="z" place="0 100" /><Key id="b" place="100 0" /></>)
    const text = screen.getByTestId('text')
    Object.defineProperties(text, { scrollHeight: { value: 500 }, clientHeight: { value: 200 } })
    text.scrollBy = (({ top }: ScrollToOptions) => { text.scrollTop = Math.min(300, text.scrollTop + top!) }) as typeof text.scrollBy
    screen.getByTestId('a').focus()
    press('ArrowDown')
    press('ArrowDown')
    expect([at(), text.scrollTop]).toEqual(['a', 300])
    press('ArrowRight')
    expect(at()).toBe('b')
  })

  it('can be switched off by a screen', () => {
    const Still = () => { useOwnArrows(); return <><Key id="a" place="0 0" /><Key id="b" place="100 0" /></> }
    show(<Still />)
    screen.getByTestId('a').focus()
    press('ArrowRight')
    expect(at()).toBe('a')
  })

  it('returns to the last place on the way back', async () => {
    document.documentElement.dataset.input = 'keys'
    const router = show(<><Key id="a" place="0 0" /><Link to="/far" data-testid="go" data-at="0 100">Go</Link></>, { '/far': <Link to="/" data-testid="nav-back">Back</Link> })
    screen.getByTestId('go').focus()
    await act(() => router.navigate('/far'))
    expect(at()).toBeFalsy()
    press('Escape')
    await screen.findByTestId('go')
    expect(at()).toBe('go')
  })
})
