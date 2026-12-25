interface Pixels { data: Uint8ClampedArray; width: number }
interface Blob { cells: number[]; x: number; y: number }

const CHANGE = 90
const LARGEST = 110

const gap = (a: Pixels, b: Pixels, i: number) => [0, 1, 2].reduce((sum, c) => sum + Math.abs(a.data[i * 4 + c]! - b.data[i * 4 + c]!), 0)

function blobsIn(cells: Set<number>, width: number): Blob[] {
  const left = new Set(cells)
  const blobs: Blob[] = []
  for (const start of cells) {
    if (!left.delete(start)) continue
    const found = [start]
    for (const at of found) for (const next of [at - 1, at + 1, at - width, at + width]) if (left.delete(next)) found.push(next)
    const [xs, ys] = [found.map((i) => i % width), found.map((i) => Math.floor(i / width))]
    blobs.push({ cells: found, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 })
  }
  return blobs
}

// Two of a kind, side by side
const likeness = (a: Blob, b: Blob) => {
  const [small, large] = [Math.min(a.cells.length, b.cells.length), Math.max(a.cells.length, b.cells.length)]
  const apart = Math.abs(a.x - b.x)
  return apart < 4 || apart > 40 || large > small * 3 ? 0 : small - Math.abs(a.y - b.y) * 4
}

// What a blink hides is an eye. The blink lies between the first two idle
// frames, so a change against only one of them is just breathing.
export function eyePixels(first: Pixels, second: Pixels, blink: Pixels): Set<number> {
  const { width } = first
  const changed = new Set(Array.from({ length: first.data.length / 4 }, (_, i) => i).filter((i) => gap(first, blink, i) > CHANGE && gap(second, blink, i) > CHANGE))
  const solid = new Set([...changed].filter((i) => [i - 1, i + 1, i - width, i + width].filter((next) => changed.has(next)).length >= 3))
  const blobs = blobsIn(solid, width).filter(({ cells }) => cells.length > 2 && cells.length < LARGEST).sort((a, b) => b.cells.length - a.cells.length).slice(0, 12)
  const pairs = blobs.flatMap((a, i) => blobs.slice(i + 1).map((b) => ({ both: [a, b], score: likeness(a, b) }))).filter(({ score }) => score > 0)
  const best = pairs.length ? pairs.reduce((a, b) => (b.score > a.score ? b : a)).both : blobs.slice(0, 1)
  // One pixel wider brings the rim back
  return new Set(best.flatMap(({ cells }) => cells.flatMap((i) => [i, i - 1, i + 1, i - width, i + width])))
}
