import { useState } from 'react'
import type { StoryLine } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'

// One line at a time, a new story starts at its first
export function useLines(lines: StoryLine[]) {
  const key = lines.map(({ text }) => text).join('|')
  const [page, setPage] = useState({ key, index: 0 })
  const index = page.key === key ? Math.min(page.index, lines.length - 1) : 0
  const turn = (to: number) => {
    audio.play('page')
    setPage({ key, index: to })
  }
  return { line: lines[index], index, last: index >= lines.length - 1, next: () => turn(index + 1), again: () => turn(0) }
}
