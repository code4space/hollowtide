import { fireEvent, render } from '@testing-library/react'
import { createElement as h, Fragment, type ReactNode } from 'react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, vi } from 'vitest'
import { Steering } from './Steering'

// Boxes come from data-at="left top"
export const drawBoxes = () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const [left, top] = (this.getAttribute('data-at') ?? '0 0').split(' ').map(Number) as [number, number]
      return DOMRect.fromRect?.({ x: left, y: top, width: 90, height: 40 }) ?? ({ left, top, right: left + 90, bottom: top + 40, width: 90, height: 40 } as DOMRect)
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    delete document.documentElement.dataset.input
  })
}

export function show(page: ReactNode, others: Record<string, ReactNode> = {}) {
  const children = Object.entries({ '/': page, ...others }).map(([path, element]) => ({ path, element }))
  const router = createMemoryRouter([{ element: h(Fragment, null, h(Outlet), h(Steering)), children }])
  render(h(RouterProvider, { router }))
  return router
}
export const press = (key: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init })
export const at = () => document.activeElement?.getAttribute('data-testid')
export const Key = ({ id, place, ...rest }: { id: string; place: string; onClick?: () => void }) =>
  h('button', { type: 'button', 'data-testid': id, 'data-at': place, ...rest }, id)
