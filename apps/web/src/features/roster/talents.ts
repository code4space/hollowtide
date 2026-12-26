import type { TalentId } from '@hollowtide/contracts'
import { conditionIcon, factIcon } from '../../lib/art'

// Said of somebody: "It heals"
export const TALENTS: Record<TalentId, { name: string; icon: string }> = {
  heals: { name: 'Heals', icon: factIcon('heal') },
  shields: { name: 'Shields', icon: factIcon('barrier') },
  taunts: { name: 'Draws hits', icon: conditionIcon('taunting') },
  revives: { name: 'Revives', icon: conditionIcon('heartstring') },
  cures: { name: 'Cures', icon: conditionIcon('regen') },
  strengthens: { name: 'Strengthens', icon: factIcon('buff') },
  quickens: { name: 'Quickens', icon: factIcon('tempo') },
  momentum: { name: 'Momentum', icon: factIcon('momentum') },
  sweeps: { name: 'Hits every foe', icon: factIcon('damage') },
  breaks: { name: 'Breaks Guard', icon: factIcon('guard') },
  strips: { name: 'Washes off', icon: factIcon('special') },
  weakens: { name: 'Weakens', icon: factIcon('debuff') },
  slows: { name: 'Slows', icon: conditionIcon('spdDown') },
  burn: { name: 'Burns', icon: conditionIcon('burn') },
  chill: { name: 'Chills', icon: conditionIcon('chill') },
  shock: { name: 'Shocks', icon: conditionIcon('shock') },
  poison: { name: 'Poisons', icon: conditionIcon('poison') },
  sleep: { name: 'Puts to sleep', icon: conditionIcon('sleep') },
  marked: { name: 'Marks', icon: conditionIcon('marked') },
  weather: { name: 'Weather', icon: factIcon('weather') },
  summons: { name: 'Calls help', icon: factIcon('summon') },
}
export const TALENT_IDS = Object.keys(TALENTS) as TalentId[]
export const talentOf = (value: string | null) => TALENT_IDS.find((id) => id === value)
