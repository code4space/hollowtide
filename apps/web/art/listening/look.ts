// Sound as pictures: loudness by pitch and time, with the level below it.
// Usage: node art/listening/look.ts out.png ultimates|sounds|voices [words that a name starts with]
import { writeFileSync } from 'node:fs'
import { RATE } from '../../src/audio/engine/dsp.ts'
import { FORMS, SOUNDS } from '../../src/audio/names.ts'
import { renderSound } from '../../src/audio/sounds/bank.ts'
import { BEATS, ULTIMATES } from '../../src/audio/sounds/ultimates/beats.ts'
import { renderUltimate } from '../../src/audio/sounds/ultimates/index.ts'
import { hertz, spectrogram } from '../../src/audio/testing/ear.ts'
import { mono } from '../../src/audio/testing/portrait.ts'
import { renderVoice } from '../../src/audio/voices/index.ts'
import { Canvas, encodePng } from '../kit/png.ts'

interface Picture {
  name: string
  samples: Float32Array
  /** Seconds worth a line. */
  marks: number[]
}

const HOP = 256
const SECOND = RATE / HOP
const SPAN = 2.75
const WIDTH = Math.round(SPAN * SECOND) + 6
const PITCH = 120
const LEVEL = 34
const TITLE = 14
const HEIGHT = TITLE + PITCH + LEVEL + 8
const COLUMNS = 5
const LOW = 45
const HIGH = 12_000
const RANGE = 66

// 3 by 5 letters, one hex digit a row
const LETTERS: Record<string, string> = {
  a: '25755', b: '65656', c: '34443', d: '65556', e: '74647', f: '74644', g: '34553', h: '55755', i: '72227', j: '11152', k: '55655', l: '44447', m: '57755',
  n: '65555', o: '25552', p: '65644', q: '25573', r: '65655', s: '34216', t: '72222', u: '55557', v: '55552', w: '55775', x: '55255', y: '55222', z: '71247',
  0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71111', 8: '75757', 9: '75717', '.': '00002', ' ': '00000',
}
const HEAT = [[8, 8, 24], [34, 28, 92], [128, 38, 120], [222, 90, 60], [250, 190, 80], [255, 252, 230]]

function heat(share: number) {
  const place = Math.min(0.999, Math.max(0, share)) * (HEAT.length - 1)
  const from = HEAT[Math.floor(place)]!
  const to = HEAT[Math.floor(place) + 1]!
  // few colours keep the file small
  return from.map((value, i) => Math.round((value + (to[i]! - value) * (place % 1)) / 6) * 6)
}

function write(sheet: Canvas, text: string, left: number, top: number) {
  [...text.toLowerCase()].forEach((letter, i) => [...(LETTERS[letter] ?? '00000')].forEach((row, y) => {
    for (let x = 0; x < 3; x++) if (Number.parseInt(row, 16) & (4 >> x)) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) sheet.set(left + i * 8 + x * 2 + dx, top + y * 2 + dy, [230, 230, 230])
  }))
}

function draw(sheet: Canvas, { name, samples, marks }: Picture, left: number, top: number) {
  write(sheet, `${name} ${(samples.length / RATE).toFixed(2)}`, left, top)
  const rows = spectrogram(samples, HOP)
  const peak = Math.max(...rows.map((row) => Math.max(...row)))
  rows.slice(0, WIDTH - 6).forEach((row, x) => {
    for (let y = 0; y < PITCH; y++) {
      const at = (step: number) => (LOW * (HIGH / LOW) ** (1 - step / PITCH)) / hertz(1)
      let most = 0
      for (let bin = Math.round(at(y + 1)); bin <= Math.round(at(y)); bin++) most = Math.max(most, row[bin] ?? 0)
      sheet.set(left + x, top + TITLE + y, heat(1 + (10 * Math.log10(most / peak + 1e-12)) / RANGE))
    }
    const loud = samples.subarray(x * HOP, (x + 1) * HOP).reduce((most, value) => Math.max(most, Math.abs(value)), 0)
    for (let y = 0; y < Math.round(loud * LEVEL); y++) sheet.set(left + x, top + TITLE + PITCH + LEVEL - y, [120, 190, 170])
  })
  for (const mark of marks) for (let y = 0; y < 6; y++) sheet.set(left + Math.round(mark * SECOND), top + TITLE + y, [255, 255, 255])
}

const joined = (parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0))
  parts.reduce((at, part) => (out.set(part, at), at + part.length), 0)
  return out
}

const SOURCES: Record<string, () => { name: string; picture: () => Omit<Picture, 'name'> }[]> = {
  ultimates: () => ULTIMATES.map((id) => ({
    name: id,
    picture: () => ({ samples: joined([mono(renderUltimate(id, 'rise')), mono(renderUltimate(id, 'strike'))]), marks: BEATS[id].blows.map((blow) => BEATS[id].rise + blow) }),
  })),
  sounds: () => SOUNDS.map((name) => ({ name, picture: () => ({ samples: renderSound(name), marks: [] }) })),
  voices: () => FORMS.map((form) => ({
    name: form,
    picture: () => ({ samples: joined([renderVoice(form, 'hurt')[0]!, renderVoice(form, 'faint')[0]!]), marks: [renderVoice(form, 'hurt')[0]!.length / RATE] }),
  })),
}

const [out = 'look.png', source = 'ultimates', ...words] = process.argv.slice(2)
const chosen = SOURCES[source]!().filter(({ name }) => !words.length || words.some((word) => name.startsWith(word)))
const sheet = new Canvas(COLUMNS * WIDTH, Math.ceil(chosen.length / COLUMNS) * HEIGHT)
sheet.data.fill(255)
for (let i = 0; i < sheet.data.length; i += 4) sheet.data.set([20, 20, 28], i)
chosen.forEach(({ name, picture }, i) => draw(sheet, { name, ...picture() }, (i % COLUMNS) * WIDTH + 3, Math.floor(i / COLUMNS) * HEIGHT + 3))
writeFileSync(out, encodePng(sheet))
console.log(`${chosen.length} drawn: ${out}`)
