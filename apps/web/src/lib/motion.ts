export function prefersReducedMotion(): boolean {
  if (document.documentElement.dataset.motion === 'reduced') return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function animate(element: Element | null, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
  if (!element?.animate || prefersReducedMotion()) return
  // cancelled animations reject
  await element.animate(keyframes, options).finished.catch(() => undefined)
}
