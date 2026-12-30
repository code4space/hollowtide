import type { BattleAction, BattleStep, BattleView, PracticeId } from '@hollowtide/contracts'

// By address, so the types of the server stay out of this project
const API = `/@fs/${import.meta.dirname.replaceAll('\\', '/')}/../../../api/src/`
export const fromApi = <T,>(path: string) => import(/* @vite-ignore */ `${API}${path}`) as Promise<T>

interface Played { state: { round: number }; events: BattleStep['events']; opening?: unknown }
interface Drills {
  openDrill: (id: PracticeId) => Played
  playDrill: (state: unknown, action: BattleAction) => Played
  refusalTo: (state: unknown, action: BattleAction) => string | null
  answerTo: (state: unknown) => BattleAction | null
}

export async function loadFights() {
  const [{ openDrill, playDrill, refusalTo, answerTo }, { battleView }] = await Promise.all([
    fromApi<Drills>('engine/drills/index.ts'),
    fromApi<{ battleView: (state: unknown, viewer: 0, card: object) => BattleView }>('engine/view.ts'),
  ])

  // The same fight the server opens for a lesson
  return function start(id: PracticeId) {
    const opened = openDrill(id)
    let { state } = opened
    let version = 1
    const view = (of: unknown) => battleView(of, 0, { id: `fight-${id}`, mode: 'practice', version, rewards: null, islandId: null, lesson: id })
    return {
      opening: { battle: view(state), events: opened.events } as BattleStep,
      refusal: (action: BattleAction) => refusalTo(state, action),
      answer: () => answerTo(state),
      act(action: BattleAction): BattleStep {
        const next = playDrill(state, action)
        state = next.state
        version += 1
        return { battle: view(state), events: next.events }
      },
    }
  }
}
