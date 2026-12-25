export interface View {
  // CSS pixels for one drawn pixel, whole on the glass of the device
  scale: number
  width: number
  height: number
  tall: boolean
}

const WIDEST = 720
const HIGHEST = 430
const ROOMY = { width: 768, height: 560 }

export function viewFor(width: number, height: number, density = 1): View {
  let wanted = width >= ROOMY.width && height >= ROOMY.height ? 3 : 2
  while (width / wanted > WIDEST || height / wanted > HIGHEST) wanted++
  const scale = Math.max(1, Math.round(wanted * density)) / density
  return { scale, width: Math.ceil(width / scale), height: Math.ceil(height / scale), tall: width <= height }
}

export const currentView = () => viewFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1)
