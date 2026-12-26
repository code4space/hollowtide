import type { SkillTarget, SkillView } from '@hollowtide/contracts'

export const SLOTS: Record<SkillView['slot'], string> = { knack: 'Knack', element: 'Element', signature: 'Signature' }
export const TARGETS: Record<SkillTarget, string> = {
  enemy: 'one foe', ally: 'one ally', self: 'itself', team: 'your team', foes: 'every foe',
}
export const aimOf = ({ anyone, target }: Pick<SkillView, 'anyone' | 'target'>) => (anyone ? 'anyone on the field' : TARGETS[target])
export const restOf = (turns: number) => (turns === 0 ? 'Ready every turn' : `Rests ${turns} ${turns === 1 ? 'turn' : 'turns'}`)
