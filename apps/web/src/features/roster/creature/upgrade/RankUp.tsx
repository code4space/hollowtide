import { useId } from 'react'
import type { Balances, CreatureView, RankUpView, SkillView } from '@hollowtide/contracts'
import { resourceIcon, treasureIcon, uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'
import { EchoHint } from '../family/EchoHint'
import { GrowthRows } from './GrowthRows'
import { Opens } from './Opens'
import { PayButton } from './PayButton'
import { Price } from './Price'
import { costsOf } from './costs'
import { Rungs } from './Rungs'
import { iconOfRank, rowsOf } from './ranks'
import { Strike } from './Strike'
import './rankUp.css'

interface UpgradeProps { creature: CreatureView; skill: SkillView; next: RankUpView; balances: Balances | undefined; onRaise: () => Promise<unknown> }

function Upgrade({ creature, skill: { id, rank, rungs }, next, balances, onRaise }: UpgradeProps) {
  const costs = costsOf(next, balances, creature.mastery)
  const ahead = rungs.filter((rung) => rung.rank > next.rank)
  return (
    <div className="roost-rankup-plan">
      <GrowthRows rows={rowsOf(next)} label={`From rank ${rank} to rank ${next.rank}`} />
      {next.opens && <Opens icon={iconOfRank(next.rank, rungs)} {...next.opens} />}
      {ahead.length > 0 && <Rungs label="Still ahead" rungs={ahead.map((rung) => ({ ...rung, key: rung.rank, icon: iconOfRank(rung.rank, rungs), at: `Rank ${rung.rank}` }))} />}
      <Price costs={costs}>{costs.some(({ coin, missing }) => coin === 'echoes' && missing > 0) && <EchoHint creature={creature} />}</Price>
      <PayButton costs={costs} label={`Raise to rank ${next.rank}`} onPay={onRaise} testId={`upgrade-skill-${id}`} />
    </div>
  )
}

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
}

// The next rank: one line, and everything about it when it is opened
export function RankUp({ creature, skill, balances, open, struck, onOpen, onRaise, onStruck }: Props) {
  const id = useId()
  const { next, name } = skill
  if (!next && !struck) return null
  return (
    <div className="roost-rankup" data-open={open}>
      {next && (
        <button type="button" className="roost-rankup-tab" aria-expanded={open} aria-controls={id} onClick={onOpen} data-testid={`open-rank-${skill.id}`}>
          <span>
            <strong>Next: rank {next.rank}</strong>
            <small>{next.opens ? <><Icon src={iconOfRank(next.rank, skill.rungs)} size={16} />opens {next.opens.name}</> : 'stronger numbers'}</small>
            <span className="sr-only"> of {name}</span>
          </span>
          <span className="roost-rankup-cost">
            <span><Icon src={resourceIcon('dust')} label="dust" />{next.dust}</span>
            {next.echoes > 0 && <span><Icon src={treasureIcon('echoes')} label="echoes" />{next.echoes}</span>}
          </span>
          <Icon src={uiIcon(open ? 'chevronUp' : 'chevronDown')} />
        </button>
      )}
      <div id={id} className="roost-rankup-body" data-struck={struck !== null} hidden={!open && !struck}>
        {next && open && <Upgrade creature={creature} skill={skill} next={next} balances={balances} onRaise={onRaise} />}
        {struck && <Strike key={struck.rank} creature={creature} raised={struck} onEnd={onStruck} />}
      </div>
    </div>
  )
}
