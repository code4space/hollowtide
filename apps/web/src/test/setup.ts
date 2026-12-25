import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

HTMLMediaElement.prototype.play = () => Promise.resolve()
HTMLMediaElement.prototype.pause = () => {}
Element.prototype.scrollIntoView = () => {}

// first lazy import is slow
configure({ asyncUtilTimeout: 10_000 })

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})
