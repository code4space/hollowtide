import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { audio } from '../audio/AudioManager'
import { Button } from './Button'
import { Modal } from './Modal'
import { Porthole } from './Porthole'

const heard = vi.spyOn(audio, 'play').mockReturnValue(undefined as never)
const names = () => heard.mock.calls.map(([name]) => name)
afterEach(() => heard.mockClear())

describe('what a touch sounds like', () => {
  it('lets only the brass plate speak before it is pressed, and only to a mouse', () => {
    render(<><Button weight="primary">Go</Button><Button>Stay</Button></>)
    const [go, stay] = screen.getAllByRole('button')
    fireEvent.pointerEnter(stay!, { pointerType: 'mouse' })
    fireEvent.pointerEnter(go!, { pointerType: 'touch' })
    expect(names()).toEqual([])
    fireEvent.pointerEnter(go!, { pointerType: 'mouse' })
    fireEvent.click(stay!)
    expect(names()).toEqual(['hover', 'press'])
  })

  it('opens and shuts a sheet', () => {
    const onClose = vi.fn()
    render(<Modal title="Log" onClose={onClose}>Page</Modal>)
    expect(names()).toEqual(['open'])
    fireEvent.click(screen.getByTestId('modal-close'))
    expect(names()).toEqual(['open', 'press', 'shut'])
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('a porthole', () => {
  const show = (props: Partial<Parameters<typeof Porthole>[0]>) => render(<Porthole place="tower" {...props} />).container
  const pictures = (box: HTMLElement) => [...box.querySelectorAll('img')].map((image) => image.getAttribute('src'))

  it('shows its place, and nothing else while nothing waits', () => {
    expect(pictures(show({}))).toEqual(['/icons/emblem/tower-life.png', '/icons/emblem/tower-life-lit.png'])
  })

  it('has a lid and a lock while it is closed', () => {
    expect(pictures(show({ lid: 'shut', locked: true })).slice(2)).toEqual(['/icons/emblem/lid.png', '/icons/ui/lock.png'])
  })

  it('shines when something waits', () => {
    expect(pictures(show({ waits: true }))).toContain('/icons/emblem/beacon.png')
  })
})
