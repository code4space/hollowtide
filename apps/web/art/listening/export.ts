// Usage: node art/listening/export.ts [track names, or: jingles effects ultimates lastwords]
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { renderSong } from '../../src/audio/engine/render.ts'
import { FORMS, JINGLES, SOUNDS, TRACKS } from '../../src/audio/names.ts'
import { songs } from '../../src/audio/score/index.ts'
import { jingles } from '../../src/audio/score/jingles.ts'
import { renderSound } from '../../src/audio/sounds/bank.ts'
import { ULTIMATES } from '../../src/audio/sounds/ultimates/beats.ts'
import { renderUltimate } from '../../src/audio/sounds/ultimates/index.ts'
import { renderVoice } from '../../src/audio/voices/index.ts'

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

/** One long file, and a list that says when each sound begins. */
function saveList(file: string, sounds: { name: string; pair: Pair }[]) {
  const gap = RATE * 0.6
  let at = 0
  const lines = sounds.map(({ name, pair }) => {
    const line = `${(at / RATE).toFixed(1).padStart(6)}s  ${name}`
    at += pair[0].length + gap
    return line
  })
  save(file, join(sounds.map(({ pair }) => pair), gap))
  writeFileSync(path.join(import.meta.dirname, `${file}.txt`), `${lines.join('\n')}\n`)
  console.log(`${file}.wav, ${file}.txt`)
}

const asPair = (sides: Float32Array[]): Pair => [sides[0]!, sides[1] ?? sides[0]!]
const words = process.argv.slice(2)
const wants = (name: string) => !words.length || words.includes(name)

for (const name of TRACKS) {
  if (!wants(name)) continue
  const { base, danger } = renderSong(songs[name])
  const [left, right] = base
  // second pass adds the danger layer
  const again: Pair = danger ? [left.map((value, i) => value + danger[i]!), right.map((value, i) => value + danger[i]!)] : base
  save(name, join([base, again]))
  console.log(`${name}.wav`)
}

if (wants('jingles')) save('jingles', join(JINGLES.map((name) => renderSong(jingles[name], { loop: false }).base), RATE / 2))
if (wants('effects')) saveList('effects', SOUNDS.map((name) => ({ name, pair: asPair([renderSound(name)]) })))
if (wants('ultimates')) {
  saveList('ultimates', ULTIMATES.map((id) => ({ name: id, pair: join([asPair(renderUltimate(id, 'rise')), asPair(renderUltimate(id, 'strike'))]) })))
}
if (wants('lastwords')) saveList('lastwords', FORMS.map((form) => ({ name: form, pair: asPair(renderVoice(form, 'faint')) })))
