import { lazy, Suspense, useState } from 'react'
import type { Balances, CreatureView, RankUpView, SkillView, UltimateView } from '@hollowtide/contracts'
import { useUpgradeSkillMutation } from '../../../api/endpoints'
import { useOwnSounds } from '../../../audio/OwnSounds'
import { noteUp } from '../../../audio/tuning'
import type { Reactions } from '../../../life/reactions'
import { treasureIcon } from '../../../lib/art'
import { prefersReducedMotion } from '../../../lib/motion'
import { Icon } from '../../../ui/Icon'
import { Purse } from '../../../ui/Purse'
import { ErrorAlert } from '../../../ui/states'
import { AbilityCard, UltimateCard } from './AbilityCard'

const Watch = lazy(() => import('../../battle/theatre/Watch'))
const Gained = lazy(() => import('./upgrade/Gained'))

// The medal lands together with the strike
const COIN_WAITS = 50
const FIRST_RAISED = 2

interface Raised { skillId: string; name: string; to: RankUpView; ended: boolean }

function newsOf({ name, to: { rank, grows, opens } }: Raised) {
  const numbers = grows.map(({ label, from, to }) => `${label} ${from} to ${to}`).join(', ')
  return `${name} is now rank ${rank}. ${numbers}.${opens ? ` New: ${opens.name}.` : ''}`
}

interface Props { creature: CreatureView; balances: Balances | undefined; onReact: (kind: Reactions) => void }

export function AbilitiesPanel({ creature, balances, onReact }: Props) {
  const [upgradeSkill, upgrade] = useUpgradeSkillMutation()
  const [watched, setWatched] = useState<SkillView | UltimateView | null>(null)
  const [opened, setOpened] = useState<string | null>(null)
  const [raised, setRaised] = useState<Raised | null>(null)
  const [gained, setGained] = useState<Raised | null>(null)
  const sounds = useOwnSounds()

  async function raise({ id: skillId, name, next }: SkillView) {
    const { data } = await upgradeSkill({ id: creature.id, skillId })
    if (!data || !next) return
    sounds.play('rankCoin', { pitch: noteUp(next.rank - FIRST_RAISED), delay: prefersReducedMotion() ? 0 : COIN_WAITS })
    setRaised({ skillId, name, to: next, ended: false })
    onReact('levelUp')
  }
  function endStrike() {
    if (!raised || raised.ended) return
    setRaised({ ...raised, ended: true })
    if (raised.to.opens) setGained(raised)
  }
  const gainedSkill = creature.skills.find(({ id }) => id === gained?.skillId)

  return (
    <section aria-labelledby="skills-title">
      <header className="roost-kin-title">
        <h2 id="skills-title">What it can do</h2>
        <div className="roost-abilities-purse">
          {balances && <Purse balances={balances} show={['dust']} />}
          <span className="pill" title="Echoes of its family"><Icon src={treasureIcon('echoes')} label="Echoes of its family" /><span className="num">{creature.mastery.echoes}</span></span>
        </div>
      </header>
      <ul className="roost-abilities">
        {creature.skills.map((skill) => (
          <AbilityCard
            key={skill.id}
            creature={creature}
            skill={skill}
            balances={balances}
            open={opened === skill.id}
            struck={raised?.skillId === skill.id && !raised.ended ? raised.to : null}
            onOpen={() => setOpened(opened === skill.id ? null : skill.id)}
            onRaise={() => raise(skill)}
            onStruck={endStrike}
            onWatch={() => setWatched(skill)}
          />
        ))}
        <UltimateCard ultimate={creature.ultimate} onWatch={() => setWatched(creature.ultimate)} />
      </ul>
      <p className="sr-only" role="status">{raised && newsOf(raised)}</p>
      <ErrorAlert error={upgrade.error} />
      {watched && <Suspense><Watch creatureId={creature.id} move={watched} onClose={() => setWatched(null)} /></Suspense>}
      {gained && gainedSkill && <Suspense><Gained creatureId={creature.id} skill={gainedSkill} rank={gained.to.rank} onClose={() => setGained(null)} /></Suspense>}
    </section>
  )
}
