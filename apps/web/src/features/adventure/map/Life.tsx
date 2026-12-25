import type { CSSProperties } from 'react'
import type { Wind } from '@hollowtide/contracts'
import { at, type DrawnName } from '../art'
import { Drawn } from '../Drawn'
import type { LandId } from '../lands'

interface Being { name: DrawnName; frames: number; move: 'fly' | 'hover' | 'rise' | 'drift' | 'stay'; spots: readonly (readonly [number, number])[] }

const LIFE: Record<LandId, Being> = {
  drybell: { name: 'life-gull', frames: 2, move: 'fly', spots: [[60, 26], [150, 60], [250, 20]] },
  lanternmire: { name: 'life-firefly', frames: 4, move: 'hover', spots: [[52, 98], [84, 150], [120, 70], [152, 176], [196, 92], [232, 132], [268, 66], [302, 150], [336, 90], [26, 190], [218, 208]] },
  kiln: { name: 'life-ember', frames: 2, move: 'rise', spots: [[72, 128], [84, 118], [94, 134], [102, 112], [142, 116], [236, 158], [244, 148], [252, 162], [274, 112]] },
  vane: { name: 'life-puff', frames: 1, move: 'drift', spots: [[30, 40], [180, 72], [110, 150], [280, 196], [330, 24]] },
  stillwater: { name: 'life-gleam', frames: 4, move: 'stay', spots: [[70, 116], [48, 24], [330, 140], [256, 118], [20, 176], [128, 214], [296, 40], [232, 210]] },
}

// Small things that go on without the player
export function Life({ island, wind }: { island: LandId; wind: Wind | null }) {
  const { name, frames, move, spots } = LIFE[island]
  return (
    <div className="life" data-move={move} data-wind={wind} aria-hidden>
      {spots.map(([x, y], i) => (
        <span key={`${x}-${y}`} style={{ ...at(x, y), '--i': i } as CSSProperties}>
          <Drawn name={name} frames={frames} />
        </span>
      ))}
    </div>
  )
}
