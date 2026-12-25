import { lazy, Suspense, useState } from 'react'
import type { Balances, CreatureView, SkillView, UltimateView } from '@hollowtide/contracts'
import { useUpgradeSkillMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { Purse } from '../../../ui/Purse'
import { ErrorAlert } from '../../../ui/states'
import { AbilityCard, UltimateCard } from './AbilityCard'

const Watch = lazy(() => import('../../battle/theatre/Watch'))

export function AbilitiesPanel({ creature, balances }: { creature: CreatureView; balances: Balances | undefined }) {
  const [upgradeSkill, upgrade] = useUpgradeSkillMutation()
  const [watched, setWatched] = useState<SkillView | UltimateView | null>(null)
  const [raised, setRaised] = useState<SkillView | null>(null)

  async function raise(skillId: string) {
    const result = await upgradeSkill({ id: creature.id, skillId })
    const skill = result.data?.skills.find((entry) => entry.id === skillId)
    if (!skill) return
    audio.play('grow', { pitch: 1 + skill.rank * 0.08 })
    setRaised(skill)
  }

  return (
    <section aria-labelledby="skills-title">
      <header className="roost-kin-title">
        <h2 id="skills-title">What it can do</h2>
        {balances && <Purse balances={balances} show={['dust']} />}
      </header>
      <ul className="roost-abilities">
        {creature.skills.map((skill) => (
          <AbilityCard
            key={skill.id}
            skill={skill}
            dust={balances?.dust}
            busy={upgrade.isLoading}
            raised={raised?.id === skill.id}
            onRaise={() => raise(skill.id)}
            onWatch={() => setWatched(skill)}
          />
        ))}
        <UltimateCard ultimate={creature.ultimate} onWatch={() => setWatched(creature.ultimate)} />
      </ul>
      <p className="roost-ability-news" role="status">{raised && `${raised.name} is now rank ${raised.rank}.`}</p>
      <ErrorAlert error={upgrade.error} />
      {watched && <Suspense><Watch creatureId={creature.id} move={watched} onClose={() => setWatched(null)} /></Suspense>}
    </section>
  )
}
