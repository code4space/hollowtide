import { describe, expect, it } from 'vitest'
import { BEATS, beatsOf, ULTIMATES } from './beats'

const KITS = import.meta.glob<string>('../../../../../api/src/content/kits/*.ts', { eager: true, query: '?raw', import: 'default' })

/** Every ultimate as the server writes it: id, and the number of shots where it says so. */
const written = Object.values(KITS).flatMap((source) => source.split("ultimate('").slice(1).map((text) => {
  const [id] = text.split("'")
  const effects = text.split('\n').slice(0, 2).join(' ')
  const shots = /shots: (\d+)/.exec(effects) ?? /\bhits: (\d+)/.exec(effects)
  return { id: id!, shots: shots ? Number(shots[1]) : null }
}))

describe('beats of the ultimates', () => {
  it('knows every ultimate of the kits and no other', () => {
    expect(written.length).toBeGreaterThan(50)
    expect([...ULTIMATES].sort()).toEqual(written.map(({ id }) => id).sort())
  })

  it('has one blow for every shot', () => {
    for (const { id, shots } of written) if (shots) expect(beatsOf(id).blows, id).toHaveLength(shots)
  })

  it.each(ULTIMATES)('%s leaves room to move in, and time to ring out', (id) => {
    const { rise, blows } = BEATS[id]
    expect(rise).toBeGreaterThanOrEqual(0.5)
    expect(rise).toBeLessThanOrEqual(0.9)
    expect(blows.length).toBeGreaterThan(0)
    expect([...blows].sort((a, b) => a - b)).toEqual([...blows])
    expect(blows.at(-1)).toBeLessThanOrEqual(1.1)
  })

  it('has plain beats for an unknown one', () => {
    expect(beatsOf('toString').blows).toEqual([0])
  })
})
