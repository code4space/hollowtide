import type { View } from '../../../stage/view'

export interface Corner { x: number; y: number; stand: 'stand-red' | 'stand-blue'; size: '' | '-mid' | '-small'; apart: number }
export interface Places {
  horizon: number
  // First and last row of the ring floor
  back: number
  edge: number
  bell: { x: number; y: number }
  team: Corner
  rival: Corner
  wave: number
}

export const STANDS = { '': 212, '-mid': 168, '-small': 104 } as const
const APART = { '': 62, '-mid': 50, '-small': 30 } as const
const corner = (stand: Corner['stand'], size: Corner['size'], x: number, y: number): Corner => ({ x: Math.round(x), y, stand, size, apart: APART[size] })

// Phones look across, wide windows along
export function placesFor({ width, height, tall }: View): Places {
  if (tall) {
    const tablet = width > 230
    const y = Math.min(152, Math.round(height * (tablet ? 0.41 : 0.37)))
    const near = y + (tablet ? 56 : 60)
    return {
      horizon: y - 46, back: y - 24, edge: near + 32,
      bell: { x: Math.round(width * 0.24), y },
      team: corner('stand-red', '-mid', width / 2, near),
      rival: corner('stand-blue', tablet ? '-mid' : '-small', width * (tablet ? 0.66 : 0.71), y),
      wave: Math.round(width * 0.62),
    }
  }
  const y = Math.max(142, Math.round(height * 0.56))
  const roomy = width >= 560
  const size = roomy ? '' : '-mid'
  const aside = Math.min(236, roomy ? width * 0.3 : 39 + 8 + STANDS[size] / 2, width / 2 - STANDS[size] / 2 - 3)
  return {
    horizon: y - 58, back: y - 26, edge: y + 28,
    bell: { x: Math.round(width / 2), y: y - 4 },
    team: corner('stand-red', size, width / 2 - aside, y),
    rival: corner('stand-blue', size, width / 2 + aside, y),
    wave: Math.round(width / 2 - aside * 0.55),
  }
}

// Button places in screen pixels
export function overlayOf(view: View) {
  const { edge, bell, team, rival } = placesFor(view)
  const px = (drawn: number) => `${Math.round(drawn * view.scale)}px`
  const signWide = view.tall ? view.width * (view.width > 230 ? 0.54 : 0.5) : STANDS[rival.size] - 8
  const signLeft = Math.min(view.width - signWide - 5, rival.x - signWide / 2)
  return {
    '--edge-y': px(edge), '--dot': `${view.scale}px`,
    '--team-x': px(team.x - STANDS[team.size] / 2), '--team-y': px(team.y - 72), '--team-w': px(STANDS[team.size]), '--team-h': px(96),
    '--bell-x': px(bell.x - 30), '--bell-y': px(bell.y - 78), '--bell-w': px(60), '--bell-h': px(62),
    '--sign-x': px(signLeft), '--sign-w': px(signWide),
  }
}
