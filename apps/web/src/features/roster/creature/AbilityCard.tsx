import type { Balances, CreatureView, RankUpView, SkillView, UltimateView } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import { Explained } from '../dossier/Explained'
import { aimOf, restOf, SLOTS, TARGETS } from '../dossier/moveWords'
import { Pips } from './upgrade/Pips'
import { RankUp } from './upgrade/RankUp'
import { iconOfRank } from './upgrade/ranks'
import './ability.css'

interface Props {
  creature: CreatureView
  skill: SkillView
  balances: Balances | undefined
  open: boolean
  // The rank that is being struck right now
  struck: RankUpView | null
  onOpen: () => void
  onRaise: () => Promise<unknown>
  onStruck: () => void
  onWatch: () => void
}

const WatchButton = ({ name, onWatch }: { name: string; onWatch: () => void }) => (
  <Button tone="dark" size="small" className="roost-watch" aria-label={`Watch ${name}`} onClick={onWatch} data-testid="watch-move">Watch</Button>
)

// What its ranks have opened already
const Kept = ({ rungs }: Pick<SkillView, 'rungs'>) => {
  const kept = rungs.filter(({ reached }) => reached)
  return kept.length > 0 && (
    <ul className="roost-ability-kept" aria-label="Opened by its ranks">
      {kept.map(({ rank, name, text }) => <li key={rank}><Icon src={iconOfRank(rank, rungs)} /><span><b>{name}</b> {text}.</span></li>)}
    </ul>
  )
}

export function AbilityCard({ creature, skill, balances, open, struck, onOpen, onRaise, onStruck, onWatch }: Props) {
  const { name, slot, element, description, cooldown, rank, maxRank, rungs, next, unlocksAt, grows, facts } = skill
  const locked = unlocksAt !== null
  return (
    <li className="roost-ability" data-locked={locked} data-struck={struck !== null} data-slot={slot}>
      <span className="roost-ability-tag"><Icon src={locked ? uiIcon('lock') : element ? elementIcon(element) : uiIcon('paw')} />{SLOTS[slot]}<Pips rank={rank} max={maxRank} rungs={rungs} fresh={struck !== null} /></span>
      <div className="roost-ability-head">
        <h3>{name}</h3>
        <WatchButton name={name} onWatch={onWatch} />
      </div>
      <p>{description}.</p>
      <Facts facts={facts} as={Explained} />
      <p className="roost-ability-facts">{locked ? `Wakes at level ${unlocksAt}` : `${restOf(cooldown)}, for ${aimOf(skill)}`}</p>
      <Kept rungs={rungs} />
      {grows && <p className="roost-ability-grown"><Icon src={uiIcon('turn')} /><span><strong>Once it has grown:</strong> {grows.charAt(0).toLowerCase() + grows.slice(1)}.</span></p>}
      <RankUp creature={creature} skill={skill} balances={balances} open={open} struck={struck} onOpen={onOpen} onRaise={onRaise} onStruck={onStruck} />
      {!locked && !next && <p className="roost-ability-facts">It knows this by heart.</p>}
    </li>
  )
}

const SHARE_OF_TRAINING = 3

export const UltimateCard = ({ ultimate: { name, description, element, target, facts, training }, onWatch }: { ultimate: UltimateView; onWatch: () => void }) => (
  <li className="roost-ability" data-slot="ultimate" data-testid="ultimate-card">
    <span className="roost-ability-tag"><Icon src={element ? elementIcon(element) : uiIcon('seal')} />Ultimate</span>
    <div className="roost-ability-head"><h3>{name}</h3><WatchButton name={name} onWatch={onWatch} /></div>
    <p>{description}.</p>
    <Facts facts={facts} as={Explained} />
    <p className="roost-ability-grown">
      <Icon src={uiIcon('turn')} />
      <span><strong>{training > 0 ? `${training}% stronger from training.` : 'Grows with training.'}</strong> Every rank of a skill adds {SHARE_OF_TRAINING}%.</span>
    </p>
    <p className="roost-ability-facts">Waits for a full bar of momentum, for {TARGETS[target]}</p>
  </li>
)
