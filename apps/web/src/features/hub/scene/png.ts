export interface Indices { width: number; height: number; data: Uint8Array }

const SIGNATURE = 8

// Reads our own palette files. Canvas read-back is not exact in every browser.
export async function readIndices(file: ArrayBuffer): Promise<Indices> {
  const view = new DataView(file)
  let [width, height] = [0, 0]
  const parts: Uint8Array<ArrayBuffer>[] = []
  for (let at = SIGNATURE; at + 8 <= file.byteLength;) {
    const size = view.getUint32(at)
    const kind = String.fromCharCode(...new Uint8Array(file, at + 4, 4))
    if (kind === 'IHDR') [width, height] = [view.getUint32(at + 8), view.getUint32(at + 12)]
    if (kind === 'IDAT') parts.push(new Uint8Array(file, at + 8, size))
    at += size + 12
  }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  if (raw.length !== (width + 1) * height) throw new Error('Not a scene sheet')
  const data = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) data.set(raw.subarray(y * (width + 1) + 1, (y + 1) * (width + 1)), y * width)
  return { width, height, data }
}
