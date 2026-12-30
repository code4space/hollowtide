import { useLayoutEffect } from 'react'

// The page before was scrolled, this one starts at its top
export function useFromTop(page: string) {
  useLayoutEffect(() => {
    window.scrollTo?.({ top: 0, behavior: 'instant' })
  }, [page])
}
