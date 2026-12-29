import { expect, it } from 'vitest'
import type { CreatureView } from '@hollowtide/contracts'
import { fromApi } from '../../../test/realFights'

const NOBODY = { kin: [], owned: [], towerBest: 0, secrets: 0, finished: () => false, found: () => false, marks: () => ({ echoes: 0, earned: 0 }), away: new Map(), balances: { dust: 0, bell: 0, amber: 0 } }

// Run with -u after a change of the rules
it('shows the same creatures as the server would', async () => {
  const [{ creatureView }, { speciesNamed }] = await Promise.all([
    fromApi<{ creatureView: (row: object, deeds: object) => CreatureView }>('modules/roster/creature.ts'),
    fromApi<{ speciesNamed: (name: string) => { id: number } }>('content/species.ts'),
  ])
  const met = new Set(['Brinehelm', 'Maelshield', 'Buccanotter'].map((name) => speciesNamed(name).id))
  const creature = (name: string, level: number, star: number) => creatureView({
    id: `rehearsal-${name.toLowerCase()}`, speciesId: speciesNamed(name).id, level, star, exp: 0, temperament: 'even', affinity: 60,
    roleSkillRank: 1, elementSkillRank: 1, signatureSkillRank: 1, memories: {}, care: {}, look: {}, trials: {},
  }, { ...NOBODY, met })
  const line = [creature('Brinepup', 16, 1), creature('Brinehelm', 34, 2)].map((one) => ({ ...one, bond: { ...one.bond, mood: 'content' } }))
  expect(line.every(({ evolutions }) => evolutions.every(({ changes, needs }) => changes && needs.every(({ known }) => known)))).toBe(true)
  await expect(`${JSON.stringify(line, null, 1)}\n`).toMatchFileSnapshot('./sample.json')
})
