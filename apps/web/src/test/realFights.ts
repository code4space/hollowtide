import type { BattleAction, BattleStep, BattleView, PracticeId } from '@hollowtide/contracts'

// By address, so the types of the server stay out of this project
const API = `/@fs/${import.meta.dirname.replaceAll('\\', '/')}/../../../api/src/`
export const fromApi = <T,>(path: string) => import(/* @vite-ignore */ `${API}${path}`) as Promise<T>

interface Played { state: unknown; events: BattleStep['events']; opening?: unknown }
interface Engine {
  createBattle: (options: object) => Played
  applyAction: (state: unknown, side: 0, action: BattleAction) => Played
}
interface LessonFight { team: string[]; foes: string[]; level: number; foeLevel: number; commands?: string[]; ahead?: object }

export async function loadFights() {
  const [{ createBattle, applyAction }, { battleView }, { unitSetup }, { creatureStats }, { speciesNamed }, { LESSONS }] = await Promise.all([
    fromApi<Engine>('engine/battle.ts'),
    fromApi<{ battleView: (state: unknown, viewer: 0, card: object) => BattleView }>('engine/view.ts'),
    fromApi<{ unitSetup: (...of: unknown[]) => unknown }>('engine/setup.ts'),
    fromApi<{ creatureStats: (...of: unknown[]) => unknown }>('engine/stats.ts'),
    fromApi<{ speciesNamed: (name: string) => unknown }>('content/species.ts'),
    fromApi<{ LESSONS: { id: PracticeId; fight?: LessonFight }[] }>('content/practice.ts'),
  ])
  const fighter = (level: number) => (name: string) => {
    const species = speciesNamed(name)
    return unitSetup(species, level, creatureStats(species, level, 1, 'even'))
  }

  // The same fight the server opens for a lesson
  return function start(id: PracticeId, seed: number) {
    const { team, foes, level, foeLevel, commands, ahead } = LESSONS.find((lesson) => lesson.id === id)!.fight!
    const opened = createBattle({ seed, teams: [team.map(fighter(level)), foes.map(fighter(foeLevel))], ai: [null, 'trainer'], commands: [commands ?? null, null], ahead })
    let { state } = opened
    let version = 1
    const view = (of: unknown) => battleView(of, 0, { id: `fight-${seed}`, mode: 'practice', version, rewards: null, islandId: null, lesson: id })
    return {
      opening: { battle: view(state), events: opened.events } as BattleStep,
      act(action: BattleAction): BattleStep {
        const next = applyAction(state, 0, action)
        state = next.state
        version += 1
        return { battle: view(state), events: next.events }
      },
    }
  }
}
