import { uiArt } from '../lib/art'

// Pressed and lit frames must be there before the first touch
const LATER = [
  'btn-hover', 'btn-down', 'btn-off', 'btn-on', 'btn-brass-hover', 'btn-brass-down', 'btn-timber-hover', 'btn-timber-down',
  'btn-night-hover', 'btn-night-down', 'paper-lit', 'slot-on', 'field-on', 'tab-on', 'keycap', 'bracket', 'tip', 'scrim', 'bar', 'key-arrow', 'swell',
]

let held: HTMLImageElement[] = []

export function preloadArt() {
  if (held.length > 0) return
  held = LATER.map((name) => {
    const image = new Image()
    image.src = uiArt(name)
    return image
  })
}
