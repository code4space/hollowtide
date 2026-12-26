import { expect, it } from 'vitest'
import { blowOf } from '../blow'
import { massOf } from './mass'
import { recoilOf } from './recoil'

const heavy = blowOf({ share: 0.35 })
const thrown = (over: Partial<Parameters<typeof recoilOf>[1]> = {}) => recoilOf(heavy, { mass: 1, scale: 3, away: 1, pace: 1, ...over })
const reach = ({ keyframes }: ReturnType<typeof recoilOf>) => Math.max(...keyframes.map(({ transform }) => Math.abs(Number(/translate\((-?\d+)px/.exec(String(transform))?.[1] ?? 0))))

it('throws a small body further than a large one', () => {
  expect(massOf('thimbloom')).toBeLessThan(massOf('buccanotter'))
  expect(reach(thrown({ mass: 0.7 }))).toBeGreaterThan(reach(thrown({ mass: 1.4 })))
})
it('throws away from whoever hit it, and brings it home', () => {
  expect(String(thrown({ away: -1 }).keyframes[3]!.transform)).toContain('translate(-')
  expect(thrown().keyframes.at(-1)!.transform).toBe('none')
})
it('keeps its steps in order, and is twice as short at double speed', () => {
  const offsets = thrown().keyframes.map(({ offset }) => offset!)
  expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
  expect(thrown({ pace: 2 }).duration).toBeCloseTo(thrown().duration / 2)
})
