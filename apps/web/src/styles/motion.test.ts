import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const tokens = readFileSync('src/styles/tokens.css', 'utf8')
const msOf = (name: string) => Number(new RegExp(`--motion-${name}: (\\d+)ms`).exec(tokens)![1])
// More folders may join
const ON_THE_CLOCK = ['styles', 'ui', 'app', 'features/hub', 'features/guide', 'features/practice']
const sheetsIn = (folder: string) => readdirSync(join('src', folder), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.css')).map((file) => join('src', folder, file))

describe('one clock for every motion', () => {
  it('answers a finger at once, and never keeps a player waiting between pages', () => {
    expect(msOf('press')).toBeLessThanOrEqual(80)
    expect(msOf('fast')).toBeLessThanOrEqual(120)
    expect(msOf('panel')).toBeLessThanOrEqual(180)
    expect(msOf('page')).toBeLessThan(250)
  })

  // Loops count in seconds, calm motion turns all into 1ms
  it.each(ON_THE_CLOCK.flatMap(sheetsIn))('%s brings no milliseconds of its own', (file) => {
    const own = readFileSync(file, 'utf8').split('\n').filter((line) => /(animation|transition)[\w-]*:[^;]*(?<![\w-])\d+ms/.test(line) && !line.includes('1ms !important'))
    expect(own).toEqual([])
  })
})
