import type { AlmanacPage, Balances, CoverView, CreatureView, EvolveResult, PlayerView, SkillView, TrialBody } from '@hollowtide/contracts'
import { EVERY_FEATURE } from '../../src/features/guide/features'
import { RESOURCE_NAMES } from '../../src/lib/game'
import { rehearse } from '../../../api/src/modules/practice/rehearsal.ts'
import { skillsFor } from '../../../api/src/content/skills.ts'
import { speciesNamed } from '../../../api/src/content/species.ts'
import { strongAgainst } from '../../src/features/roster/evolution/great/trialWords'
import { abilityAt, atStar, briefOf, CAIRNOX, familyAt, stats } from '../../src/features/roster/testing'
import { SCENES } from './scenes'

const WAIT_MS = 120
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const refusal = (message: string) => json({ error: { code: 'NOT_NOW', message } }, 409)

const friend = (id: string, name: string, level: number): CreatureView => ({ ...SCENES.young!().kin, id, level, species: { ...CAIRNOX, id: speciesNamed(name).id, name, sprite: name.toLowerCase(), elements: speciesNamed(name).elements, role: speciesNamed(name).role }, evolutions: [], stats: stats(level, 4), power: level * 38 })

const coversOf = (foes: string | null, crew: readonly CreatureView[]): CoverView[] => (foes ? foes.split(',') : []).map((foe) => {
  const elements = foe.split('.') as CoverView['foe']
  const weakTo = strongAgainst(elements)
  return { foe: elements, weakTo, by: crew.filter(({ species }) => species.elements.some((element) => weakTo.includes(element))).map(({ species }) => species.name) }
})

// Plays the server for one page: it takes the price, and gives what was shown
export function serve(state: string) {
  const scene = (SCENES[state] ?? SCENES.young!)()
  let { kin } = scene
  const crew = [friend('f1', 'Buccanotter', 34), friend('f2', 'Kettlewren', 22), friend('f3', 'Slagbuck', 36), friend('f4', 'Lullamoth', 35), friend('f5', 'Erminence', 29)]
  Object.assign(crew[0]!, { origin: 'grown' })
  Object.assign(crew[1]!, { awayUntil: new Date(Date.now() + 7_300_000).toISOString() })
  crew[2] = { ...atStar(crew[2]!, 5), mastery: briefOf(familyAt(20, 4)) }
  Object.assign(crew[3]!, { origin: null })
  const balances = { ...Object.fromEntries(Object.keys(RESOURCE_NAMES).map((name) => [name, 0])), ...scene.purse } as Balances
  const player = (): PlayerView => ({
    id: 'p1', username: 'Marlow', trainerLevel: 12, trainerExp: 20, trainerExpToNext: 100, balances: { ...balances }, creatureCount: 6, needsStarter: false, loadout: ['c1', 'f1', 'f3'],
    record: { wins: 40, losses: 3 }, title: null, flag: null, goalsReady: 0, towerBest: 0, storyFinished: false, journey: { step: null, open: [...EVERY_FEATURE] },
  })
  const page = (id: number) => ({
    entry: { id, chapter: 'stone', family: 2501, state: 'befriended', species: kin.species, knowledge: 2, epithet: 'The Ring That Stayed', rumour: '', source: 'wild' }, mastery: { ...scene.family, echoes: kin.mastery.echoes },
    secrets: [], family: [], knowledge: { level: 2, name: 'Known', next: null }, origin: 'It was a pile of stones once. One morning it had moved.', nature: 'It stands its ground.', habitat: 'High moors', diet: 'Moss',
    found: { places: [{ id: 'glade', name: 'The Glade' }, { id: 'stair', name: 'The Stair' }], text: 'It comes when nobody hurries.' }, creatureId: 'c1',
  }) as unknown as AlmanacPage
  const raise = (skill: SkillView) => abilityAt(skill.rank + 1, { id: skill.id, name: skill.name, slot: skill.slot, description: skill.description, element: skill.element, target: skill.target, cooldown: skill.cooldown, signature: skill.signature, grows: skill.grows })

  const routes: Record<string, (body: never, params: URLSearchParams) => Response> = {
    'POST auth/refresh': () => json({ accessToken: 'token', player: player() }),
    'GET player': () => json(player()),
    'GET battles/active': () => json({ battle: null }),
    'GET roster/c1': () => json(kin),
    'GET roster': () => json({ creatures: [kin, ...crew], total: 6, page: 1, pageCount: 1 }),
    'GET roster/scout': (_, params) => json({ team: { bonuses: [], bonds: [], gap: null, covers: coversOf(params.get('foes'), crew), fears: [], worries: [], talents: [], power: 900, speed: 70 }, looks: (params.get('looks') ?? '').split(',').filter(Boolean).map((id) => lookOf(id)) }),
    'GET teams': () => json({ teams: [] }),
    'GET almanac': () => json({ befriended: 1, met: 1, total: 1, entries: [page(kin.species.id).entry], milestones: [] }),
    'POST roster/c1/skill': ({ skillId }: { skillId: string }) => {
      const skill = kin.skills.find(({ id }) => id === skillId)
      if (!skill?.next) return refusal('It knows this by heart')
      balances.dust -= skill.next.dust
      kin = { ...kin, mastery: { ...kin.mastery, echoes: kin.mastery.echoes - skill.next.echoes }, skills: kin.skills.map((one) => (one === skill ? raise(one) : one)) }
      return json(kin)
    },
    'POST roster/c1/star': () => {
      balances.shard -= kin.starNext!.shards
      kin = atStar(kin, kin.star + 1)
      return json(kin)
    },
    'GET roster/c1/rehearsal': () => json(rehearse(speciesNamed(kin.species.name), { side: 0, skillId: skillsFor(speciesNamed(kin.species.name)).find(({ slot }) => slot === 'element')!.id })),
    'POST roster/c1/trial': (body: TrialBody) => refusal(`${body.creatureIds.length} of you stand at the water. The fight begins in the real game.`),
    'POST roster/c1/evolve': ({ targetSpeciesId }: { targetSpeciesId: number }) => {
      const path = kin.evolutions.find(({ speciesId }) => speciesId === targetSpeciesId)!
      const from = { species: kin.species, stats: kin.stats, power: kin.power }
      const grown = { ...kin, species: path.species!, stats: path.changes!.stats, evolutions: [], origin: 'raised' as const, skills: kin.skills.map((skill) => (skill.slot === 'signature' ? { ...skill, id: 'new', name: path.changes!.signature.name, description: path.changes!.signature.description } : skill)), ultimate: { ...kin.ultimate, ...path.changes!.ultimate }, trait: path.changes!.trait }
      kin = grown
      return json({ creature: grown, from, balances } satisfies EvolveResult)
    },
  }
  const lookOf = (id: string) => ({ id, numbers: { level: 30, stats: stats(30, 4), power: 1100, best: { hp: 900, atk: 400, def: 500, spd: 200 } }, strong: [], wary: [], fits: false, links: [], swaps: [], best: null })

  const real = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const request = new Request(input, init)
    const { pathname, searchParams } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return real(input, init)
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS))
    const path = pathname.replace(/^\/api(\/v1)?\//, '')
    const answer = routes[`${request.method} ${path}`]
    if (answer) return answer((request.method === 'GET' ? {} : await request.clone().json().catch(() => ({}))) as never, searchParams)
    if (path.startsWith('almanac/')) return json(page(Number(path.split('/')[1])))
    const mate = /^roster\/(f\d)$/.exec(path)
    if (mate) return json(crew.find(({ id }) => id === mate[1]))
    return json({ error: { code: 'NOT_FOUND', message: `No ${request.method} ${path} here` } }, 404)
  }
}
