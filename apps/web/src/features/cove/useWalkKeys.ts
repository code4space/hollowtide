import { useEffect } from 'react'
import { topDialog } from '../../input/reach'
import type { CoveStage } from './scene/stage'

const WAYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
}
const isTyping = (target: EventTarget | null) => target instanceof Element && target.matches('input, textarea, select, [contenteditable]')

export const headingOf = (keys: ReadonlySet<string>) => {
  const [x, y] = [...keys].reduce(([ax, ay], key) => [ax + (WAYS[key]?.[0] ?? 0), ay + (WAYS[key]?.[1] ?? 0)], [0, 0])
  return { x: Math.sign(x!), y: Math.sign(y!) }
}

// Arrows and W A S D while nothing else wants them
export function useWalkKeys(stage: CoveStage | null, active: boolean) {
  useEffect(() => {
    if (!stage || !active) return
    const keys = new Set<string>()
    const steer = () => { stage.held = headingOf(keys) }
    const down = (event: KeyboardEvent) => {
      if (!WAYS[event.code] || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target) || topDialog()) return
      event.preventDefault()
      // Enter belongs to the scene again once we walk
      if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) document.activeElement.blur()
      keys.add(event.code)
      steer()
    }
    const up = (event: KeyboardEvent) => {
      if (keys.delete(event.code)) steer()
    }
    const drop = () => {
      keys.clear()
      steer()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', drop)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', drop)
      drop()
    }
  }, [stage, active])
}
