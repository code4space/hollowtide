import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { BattleView, SleeperStage, UnitView } from '@hollowtide/contracts'
import { applyAction } from '../../../../../../api/src/engine/battle'
import { dive, mended, smartFor, toTell, viewOf, type Fight } from '../../../../../tools/deep/fight'
import type { Aiming } from '../../stage/Stage'
import { foesOf } from '../figure'
import { BossHud } from '../hud/BossHud'
import { rowKinds } from '../row'
import { at, HARROW } from './fight'

const AIMING = { forecast: new Map(), main: null } as unknown as Aiming
const show = (battle: BattleView) => render(<BossHud battle={battle} aiming={AIMING} onOpen={() => {}} onPress={() => {}} />)
const withStage = (battle: BattleView, patch: Partial<SleeperStage>): BattleView => ({ ...battle, boss: { ...battle.boss!, sleeper: { ...battle.boss!.sleeper!, ...patch } } })
const withFoe = (battle: BattleView, place: number, patch: Partial<UnitView>): BattleView => {
  const foe = foesOf(battle)[place]
  return { ...battle, units: battle.units.map((unit) => (unit === foe ? { ...unit, ...patch } : unit)) }
}
const calm = viewOf(dive(HARROW).state)
const lullaby = dive({ id: 'axolullaby' }).state

describe('what the great one does next', () => {
  it('stands in the bar in a few words, in the colour of its danger', () => {
    show(withStage(calm, { next: { name: 'Tail Snap', danger: 'medium', winds: false } }))
    const next = screen.getByTestId('boss-next')
    expect(next.textContent).toBe('Next: Tail Snap, a solid hit')
    expect(next.dataset.danger).toBe('medium')
  })

  it('says when it only raises it', () => {
    show(withStage(calm, { next: { name: 'Good Night', danger: 'high', winds: true } }))
    expect(screen.getByTestId('boss-next').textContent).toContain('Next: raises Good Night')
  })

  it('leaves the place to what is raised', () => {
    const raised = viewOf(toTell(lullaby, 'goodNight'))
    show(raised)
    expect(screen.queryByTestId('boss-next')).toBeNull()
    expect(within(screen.getByTestId('tell-sign')).getByRole('img', { name: /Different moves in a row/ })).toBeTruthy()
    // Counted once is enough
    expect(screen.queryByTestId('move-row')).toBeNull()
  })
})

describe('the row Axolullaby listens for', () => {
  it('names every move that is in it, whatever the server says about it', () => {
    let state: Fight = lullaby
    const lengths = new Set<number>()
    for (let i = 0; i < 60 && state.winner === null; i++) {
      const { boss } = viewOf(state)
      const tune = (state.sleeper!.kept.tune ?? '').split(' ').filter(Boolean).map((kind) => (kind === 'defend' ? 'guard' : kind))
      const kinds = rowKinds(boss!)
      expect([[], tune]).toContainEqual(kinds)
      if (kinds.length === tune.length) lengths.add(tune.length)
      state = applyAction(mended(state), 0, smartFor(state)(state)).state
    }
    expect([...lengths].sort()).toEqual([0, 1, 2])
  })

  it('fills a place for each, and stays plain when nobody names them', () => {
    const row = { value: 2, max: 3, label: 'Different moves in a row' }
    const battle = withStage(viewOf(lullaby), { row })
    const { rerender } = show({ ...battle, boss: { ...battle.boss!, notice: 'A skill, then Attack. A third kind puts a pair of lamps out' } })
    expect(screen.getByRole('img', { name: 'Different moves in a row: 2 of 3, skill, attack' })).toBeTruthy()
    rerender(<BossHud battle={{ ...battle, boss: { ...battle.boss!, notice: 'All lamps are lit, and Good Night comes next.' } }} aiming={AIMING} onOpen={() => {}} onPress={() => {}} />)
    const places = screen.getByRole('img', { name: 'Different moves in a row: 2 of 3' }).querySelectorAll('i')
    expect([...places].map((place) => place.dataset.full)).toEqual(['true', 'true', 'false'])
  })
})

describe('a felled arm', () => {
  it('says when it is back', () => {
    const battle = withFoe(calm, 1, { hp: 0, backIn: 2 })
    show(battle)
    expect(screen.getByTestId(`part-chip-${foesOf(battle)[1]!.id}`).textContent).toContain('back in 2')
  })

  it('comes from the server that way', () => {
    const felled = foesOf(viewOf(at(HARROW, 2))).filter(({ hp }) => hp <= 0)
    expect(felled.length).toBeGreaterThan(0)
    for (const { backIn } of felled) expect(backIn).toBeGreaterThan(0)
  })
})

describe('what lies on the great one', () => {
  it('stands in its bar, also while something is raised', () => {
    const evasion = { id: 'evasion', name: 'Evasion', description: 'Dodges half of all hits.', turns: 2, good: true } as UnitView['conditions'][number]
    show(withFoe(viewOf(toTell(dive(HARROW).state, 'anchorDrop')), 0, { conditions: [evasion] }))
    expect(within(screen.getByTestId('boss-bar')).getByAltText('Evasion, 2 turns')).toBeTruthy()
  })
})

const HERE = join(process.cwd(), 'src/features/battle')
const cssOf = (...files: string[]) => files.map((file) => readFileSync(join(HERE, file), 'utf8')).join('\n')

describe('the sign', () => {
  it('grows with its words, or they would lie on the arena', () => {
    expect(cssOf('boss/hud/bosshud.css', 'boss/hud/flat.css')).not.toMatch(/\.tell-sign \{[^}]*max-height/)
  })
})

describe('no size of screen', () => {
  // Labels may go, what they stand for may not
  it.each(['.marks', '.boss-bar-weak', '.plate-vitals', '.boss-next', '.move-row', '.part-back'])('hides %s', (kept) => {
    const hidden = [...cssOf('boss/hud/bosshud.css', 'boss/hud/flat.css').matchAll(/([^{}]+)\{[^{}]*display: none/g)].flatMap(([, selector]) => selector!.split(/,(?![^(]*\))/).flatMap((one) => one.replace(/^.*:is\(|\).*$/gs, '').split(',')))
    expect(hidden.map((one) => one.trim()).filter((one) => one.endsWith(kept))).toEqual([])
  })
})
