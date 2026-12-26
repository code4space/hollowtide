import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SLEEPERS } from '../../../../../../api/src/content/sleepers'
import { songs } from '../../../../audio/score'
import { dive, toPhase, viewOf } from '../../../../../tools/deep/fight'
import { calmLook } from '../calm'
import { foesOf, lookOf } from '../figure'
import { SHOWS } from '../registry'
import { SLEEPER_SKETCHES } from '../sketches'
import type { Giant, SleeperShow, Step } from '../types'

// What every Sleeper must bring. A new one is checked as soon as it is in the registry
const PUBLIC = path.resolve(import.meta.dirname, '../../../../../public')
const sizeOf = (file: string) => { const png = readFileSync(file); return [png.readUInt32BE(16), png.readUInt32BE(20)] as const }
const total = (steps: readonly Step[]) => steps.reduce((sum, { ms }) => sum + ms, 0)

const known = Object.values(SHOWS).map((show) => [show.id, show] as const)

describe.each(known)('%s', (id, show: SleeperShow) => {
  const def = SLEEPERS.find((one) => one.id === id)!
  const phases = [1, 2, 3].map((phase) => viewOf(toPhase(dive({ id }).state, phase)))
  const keys = Object.keys(def.cycles)
  const giants = show.figures.flatMap((figure, i) => (figure.kind === 'giant' ? [{ figure, i }] : []))
  const sheetsOf = (figure: Giant, i: number) => [...new Set(phases.flatMap((battle) => [false, true].map((asleep) => figure.sheet({ ...lookOf(battle, foesOf(battle)[i]!, true), asleep }))))]
  // The moves of one figure, by its cycle and by what follows from it
  const moversOf = (move: string) => giants.filter(({ i }) => { const key = keys[i]; return key !== undefined && def.cycles[key]!.flat().includes(move) })

  it('has a figure for the lead and for each part', () => {
    for (const battle of phases) expect(foesOf(battle).length).toBeLessThanOrEqual(show.figures.length)
  })

  it('has every sheet, as large as it says', () => {
    for (const { figure, i } of giants)
      for (const name of sheetsOf(figure, i)) {
        const { width, height, columns, frames, front } = show.sheets[name]!
        const file = path.join(PUBLIC, 'sleepers', id, `${name}.png`)
        expect(sizeOf(file), name).toEqual([width * columns, height * Math.ceil(Object.keys(frames).length / columns)])
        if (front.length) expect(existsSync(file.replace('.png', '-front.png')), `${name}-front`).toBe(true)
      }
  })

  it('can take every pose it names', () => {
    for (const { figure, i } of giants) {
      const drawn = new Set(sheetsOf(figure, i).flatMap((name) => Object.keys(show.sheets[name]!.frames)))
      for (const [pose, { steps }] of Object.entries(figure.poses)) for (const step of steps) expect(drawn, `${pose}: ${step}`).toContain(step)
      for (const battle of phases) expect(Object.keys(figure.poses)).toContain(figure.rest(lookOf(battle, foesOf(battle)[i]!, true)))
    }
  })

  it('stages every move, and nothing it does not have', () => {
    expect(Object.keys(show.moves).sort()).toEqual(Object.keys(def.moves).sort())
    for (const [move, { poses, lead, ms }] of Object.entries(show.moves)) {
      for (const { figure } of moversOf(move)) for (const pose of poses) expect(Object.keys(figure.poses), move).toContain(pose)
      for (const pose of lead ?? []) expect(Object.keys(giants[0]!.figure.poses), move).toContain(pose)
      expect(ms[0] + ms[1], move).toBeLessThanOrEqual(1700)
    }
  })

  it('shows what flies when it strikes', () => {
    const blows = Object.entries(def.moves).filter(([, { skill }]) => skill.style !== 'ultimate').map(([move]) => move)
    expect(blows.filter((move) => !SLEEPER_SKETCHES[move])).toEqual([])
  })

  it('has a sign for everything it raises', () => {
    const raised = Object.entries(def.moves).filter(([, { tell }]) => tell).map(([move]) => move)
    expect(raised.filter((move) => !show.tells[move])).toEqual([])
    for (const { picture } of Object.values(show.tells)) expect(existsSync(path.join(PUBLIC, 'icons/sleeper', `${picture}.png`)), picture).toBe(true)
  })

  it('has moments that are worth it the first time, and short after that', () => {
    const { entrance, greeting, phases: turns, end, gloats } = show.moments
    for (const step of [...entrance, ...greeting, ...Object.values(turns).flat(), ...end, gloats])
      step.poses.forEach((pose, i) => { const figure = show.figures[i]; if (pose && figure?.kind === 'giant') expect(Object.keys(figure.poses)).toContain(pose) })
    for (const steps of [entrance, greeting]) expect(steps.filter(({ card }) => card)).toHaveLength(1)
    expect(total(entrance)).toBeLessThanOrEqual(5000)
    expect(total(greeting)).toBeLessThanOrEqual(1800)
    expect(Object.keys(turns)).toEqual(['2', '3'])
    for (const steps of Object.values(turns)) expect(total(steps)).toBeLessThanOrEqual(2800)
  })

  it('has a song that grows twice', () => {
    const voices = Object.values(songs[show.track].voices)
    expect(voices.some(({ danger }) => danger)).toBe(true)
    expect(voices.some(({ storm }) => storm)).toBe(true)
  })

  it('has the small pictures that everybody has', () => {
    for (const { sprite } of foesOf(phases[0]!)) for (const name of ['icon', 'portrait']) expect(existsSync(path.join(PUBLIC, 'creatures', sprite, `${name}.png`)), `${sprite}/${name}`).toBe(true)
    // Its page in the Almanac: node art/sleepers/build.ts <id>/figure
    for (const file of [`creatures/${id}/figure.png`, `book/pencil/${id}.png`]) expect(existsSync(path.join(PUBLIC, file)), file).toBe(true)
  })

  // The Undertow and the end of a fight show it without a battle
  it('can be drawn outside of a fight, awake and asleep', () => {
    const [giant] = show.figures
    if (giant?.kind !== 'giant') throw new Error('The lead is a giant')
    for (const phase of [1, 2, 3] as const) for (const asleep of [false, true]) {
      const look = calmLook(show, { phase, asleep })
      const { frames } = show.sheets[giant.sheet(look)]!
      const pose = giant.poses[giant.rest(look)]!
      expect(pose.steps.filter((step) => !frames[step])).toEqual([])
      expect(giant.eyes?.slit(look)).toBeTruthy()
    }
  })

  it('has its arena', () => {
    const { layers } = show.scene
    for (const phase of [1, 2, 3] as const) for (const { picture } of layers(phase)) expect(existsSync(path.join(PUBLIC, 'sleepers', id, `${picture}.png`)), picture).toBe(true)
  })
})
