import type { Place } from '../crew/places'
import type { Ground } from '../../../life/ground'
import type { Cover } from '../viewport'
import type { Camera } from './camera'
import { FLOOR } from './layouts'

// Room for a body, and where its face is
const MARGIN = 34
const WALL = 30
const FACE = { half: 20, top: 63, bottom: 34 }

type Spot = Pick<Place, 'x' | 'y' | 'z'>

// Would the interface hide a face here
export const isCovered = ({ left, top, scale }: Camera, { x, y, z }: Spot, covers: readonly Cover[]) =>
  covers.some((cover) =>
    cover.left < (x + FACE.half - left) * scale && cover.right > (x - FACE.half - left) * scale &&
    cover.top < (y - z - FACE.bottom - top) * scale && cover.bottom > (y - z - FACE.top - top) * scale)

export const placesInView = (camera: Camera, covers: readonly Cover[]) =>
  camera.layout.places.filter((place) =>
    place.x >= camera.left + MARGIN && place.x <= camera.left + camera.width - MARGIN && place.y - place.z - FACE.top > camera.top && !isCovered(camera, place, covers))

export function groundOf({ layout, left, width }: Camera): Ground {
  const solids = layout.props.flatMap(({ x, y, solid }) => (solid ? [{ x, y, halfX: solid[0], halfY: solid[1] }] : []))
  // Right behind the fire its poles would cross a face
  solids.push({ ...layout.fire, halfX: 30, halfY: 8 }, { x: layout.fire.x, y: layout.fire.y - 19, halfX: 20, halfY: 17 }, { ...layout.pool, halfX: 56, halfY: 10 })
  return { left: Math.max(20, left + WALL), right: left + width - WALL, back: FLOOR.back + 4, front: FLOOR.front, solids, folk: layout.perrin ? [[layout.perrin.x, layout.perrin.y]] : [] }
}
