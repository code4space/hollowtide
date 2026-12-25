import type { SkillView, UltimateView } from '@hollowtide/contracts'
import { elementIcon, resourceIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Facts } from '../../../ui/Facts'
import { Icon } from '../../../ui/Icon'
import './ability.css'

const SLOTS: Record<SkillView['slot'], string> = { knack: 'Knack', element: 'Element', signature: 'Signature' }
const TARGETS: Record<SkillView['target'], string> = {
  enemy: 'one foe', ally: 'one ally', self: 'itself', team: 'your team', foes: 'every foe',
}

interface Props {
  skill: SkillView
  dust: number | undefined
  busy: boolean
  raised: boolean
  onRaise: () => void
  onWatch: () => void
}

const WatchButton = ({ name, onWatch }: { name: string; onWatch: () => void }) => (
  <Button tone="dark" size="small" className="roost-watch" aria-label={`Watch ${name}`} onClick={onWatch} data-testid="watch-move">Watch</Button>
)

const Rank = ({ rank, max }: { rank: number; max: number }) => (
  <span className="roost-ability-rank" role="img" aria-label={`Rank ${rank} of ${max}`}>
    {Array.from({ length: max }, (_, index) => <i key={index} data-on={index < rank} />)}
  </span>
)

const rests = (turns: number) => (turns === 0 ? 'Ready every turn' : `Rests ${turns} ${turns === 1 ? 'turn' : 'turns'}`)

export function AbilityCard({ skill, dust, busy, raised, onRaise, onWatch }: Props) {
  const { id, name, slot, element, description, cooldown, target, anyone, rank, maxRank, rankBonus, unlocksAt, grows, upgradeCost, facts } = skill
  const short = upgradeCost !== null && dust !== undefined && dust < upgradeCost
  return (
    <li className="roost-ability" data-locked={unlocksAt !== null} data-raised={raised} data-slot={slot}>
      <span className="roost-ability-tag"><Icon src={unlocksAt !== null ? uiIcon('lock') : element ? elementIcon(element) : uiIcon('paw')} />{SLOTS[slot]}</span>
      <div className="roost-ability-head">
        <h3>{name}</h3>
        <Rank rank={rank} max={maxRank} />
        <WatchButton name={name} onWatch={onWatch} />
      </div>
      <p>{description}.</p>
      <Facts facts={facts} />
      <p className="roost-ability-facts">{unlocksAt !== null ? `Wakes at level ${unlocksAt}` : `${rests(cooldown)}, for ${anyone ? 'anyone on the field' : TARGETS[target]}`}</p>
      {grows && <p className="roost-ability-grown"><Icon src={uiIcon('turn')} /><span><strong>Once it has grown:</strong> {grows.charAt(0).toLowerCase() + grows.slice(1)}.</span></p>}
      {upgradeCost !== null && (
        <div className="roost-ability-next">
          <p><strong>Rank {rank + 1}</strong> makes all of it {rankBonus}% stronger.{short && ` You are ${upgradeCost - dust} dust short.`}</p>
          <Button tone="blue" disabled={busy || short} onClick={onRaise} data-testid={`upgrade-skill-${id}`}>
            Rank up
            <span className="roost-price"><Icon src={resourceIcon('dust')} /> {upgradeCost}</span>
          </Button>
        </div>
      )}
      {unlocksAt === null && upgradeCost === null && <p className="roost-ability-facts">It knows this by heart.</p>}
    </li>
  )
}

const SHARE_OF_TRAINING = 3

export const UltimateCard = ({ ultimate: { name, description, element, target, facts, training }, onWatch }: { ultimate: UltimateView; onWatch: () => void }) => (
  <li className="roost-ability" data-slot="ultimate" data-testid="ultimate-card">
    <span className="roost-ability-tag"><Icon src={element ? elementIcon(element) : uiIcon('seal')} />Ultimate</span>
    <div className="roost-ability-head"><h3>{name}</h3><WatchButton name={name} onWatch={onWatch} /></div>
    <p>{description}.</p>
    <Facts facts={facts} />
    <p className="roost-ability-grown">
      <Icon src={uiIcon('turn')} />
      <span><strong>{training > 0 ? `${training}% stronger from training.` : 'Grows with training.'}</strong> Every rank of a skill adds {SHARE_OF_TRAINING}%.</span>
    </p>
    <p className="roost-ability-facts">Waits for a full bar of momentum, for {TARGETS[target]}</p>
  </li>
)
