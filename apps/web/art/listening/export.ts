// Usage: node art/listening/export.ts [track names]
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { renderSong } from '../../src/audio/engine/render.ts'
import { JINGLES, SOUNDS, TRACKS } from '../../src/audio/names.ts'
import { songs } from '../../src/audio/score/index.ts'
import { jingles } from '../../src/audio/score/jingles.ts'
import { renderSound } from '../../src/audio/sounds/bank.ts'

const RATE = 32_000
type Pair = [Float32Array, Float32Array]

function join(parts: Pair[], gap = 0): Pair {
  const length = parts.reduce((sum, [left]) => sum + left.length + gap, 0)
  const out: Pair = [new Float32Array(length), new Float32Array(length)]
  let at = 0
  for (const [left, right] of parts) {
    out[0].set(left, at)
    out[1].set(right, at)
    at += left.length + gap
  }
  return out
}

function save(name: string, [left, right]: Pair) {
  const bytes = left.length * 4
  const file = Buffer.alloc(44 + bytes)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + bytes, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(2, 22)
  file.writeUInt32LE(RATE, 24)
  file.writeUInt32LE(RATE * 4, 28)
  file.writeUInt16LE(4, 32)
  file.writeUInt16LE(16, 34)
  file.write('data', 36)
  file.writeUInt32LE(bytes, 40)
  for (let i = 0; i < left.length; i++) {
    file.writeInt16LE(Math.round(left[i]! * 32_767), 44 + i * 4)
    file.writeInt16LE(Math.round(right[i]! * 32_767), 46 + i * 4)
  }
  writeFileSync(path.join(import.meta.dirname, `${name}.wav`), file)
}

const wanted = process.argv.slice(2)
for (const name of TRACKS) {
  if (wanted.length && !wanted.includes(name)) continue
  const { base, danger } = renderSong(songs[name])
  const [left, right] = base
  // second pass adds the danger layer
  const again: Pair = danger ? [left.map((value, i) => value + danger[i]!), right.map((value, i) => value + danger[i]!)] : base
  save(name, join([base, again]))
  console.log(`${name}.wav`)
}

if (!wanted.length) {
  save('jingles', join(JINGLES.map((name) => renderSong(jingles[name], { loop: false }).base), RATE / 2))
  const gap = RATE * 0.6
  let at = 0
  const cues = SOUNDS.map((name) => {
    const samples = renderSound(name)
    const cue = `${(at / RATE).toFixed(1).padStart(6)}s  ${name}`
    at += samples.length + gap
    return { samples, cue }
  })
  save('effects', join(cues.map(({ samples }) => [samples, samples]), gap))
  writeFileSync(path.join(import.meta.dirname, 'effects.txt'), `${cues.map(({ cue }) => cue).join('\n')}\n`)
  console.log('jingles.wav, effects.wav, effects.txt')
}
