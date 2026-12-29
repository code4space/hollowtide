import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useRef } from 'react'
import { expect, it, vi } from 'vitest'
import type { GachaState } from '@hollowtide/contracts'
import type { Spot } from '../../../stage/canvas'
import { makeShadows } from '../../../test/guests'
import type { HollowScene } from '../scene/hollow'
import { Glint } from './Glint'
import { Shapes } from './Shapes'
import { useWaters } from './useWaters'

const VIEW = { scale: 2, width: 188, height: 406, tall: true }
const sceneWith = (glint: Spot) => ({ shadows: vi.fn(), lens: vi.fn(), finding: vi.fn(), shadowSpots: () => [[96, 544], [279, 544]], findingSpot: () => glint }) as unknown as HollowScene
const onCall = vi.fn()

function Waters({ scene, shadows, look, foot = 500 }: { scene: HollowScene; shadows: GachaState['shadows']; look: boolean; foot?: number }) {
  const belt = useRef<HTMLDivElement>(null)
  const { shapes, glint } = useWaters(scene, { shadows }, { look, lens: 'spark' }, VIEW, belt)
  return (
    <>
      <div ref={(box) => { belt.current = box; if (box) Object.defineProperty(box, 'offsetTop', { value: foot, configurable: true }) }} />
      <Shapes spots={shapes} looked={null} onLook={() => undefined} onCall={onCall} />
      {glint && <Glint at={glint} busy={false} onPress={() => undefined} />}
    </>
  )
}

it('puts a place to touch on each of the two shapes', async () => {
  const scene = sceneWith([0, 0])
  const pair = makeShadows(6)
  const { rerender } = render(<Waters scene={scene} shadows={pair} look={false} />)
  expect((await screen.findByTestId('shape-1')).style.left).toBe('279px')
  expect(scene.shadows).toHaveBeenLastCalledWith(pair.options, 6)
  expect(scene.lens).toHaveBeenLastCalledWith('spark')
  fireEvent.click(screen.getByTestId('shape-1'))
  expect(onCall).toHaveBeenCalledWith(1)
  rerender(<Waters scene={scene} shadows={null} look={false} />)
  await waitFor(() => expect(screen.queryByTestId('shape-1')).toBeNull())
  expect(scene.shadows).toHaveBeenLastCalledWith(null, undefined)
})

it('shows what glints where it lies, and never under the belt', async () => {
  const { unmount } = render(<Waters scene={sceneWith([120, 300])} shadows={null} look />)
  expect((await screen.findByTestId('glint')).style.top).toBe('300px')
  unmount()
  render(<Waters scene={sceneWith([120, 640])} shadows={null} look />)
  expect((await screen.findByTestId('glint')).style.top).toBe('466px')
})

it('has nothing to touch once it was found', async () => {
  const scene = sceneWith([120, 300])
  const { rerender } = render(<Waters scene={scene} shadows={null} look />)
  await screen.findByTestId('glint')
  rerender(<Waters scene={scene} shadows={null} look={false} />)
  await waitFor(() => expect(screen.queryByTestId('glint')).toBeNull())
  expect(scene.finding).toHaveBeenLastCalledWith(false)
})
