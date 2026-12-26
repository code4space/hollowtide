import type { BossMark, BossView, ForecastView, UnitView } from '@hollowtide/contracts'
import { elementIcon, sleeperIcon, uiIcon } from '../../../../lib/art'
import { percentOf } from '../../../../lib/game'
import { GuardPips } from '../../stage/GuardPips'
import { Marks } from '../../stage/Marks'
import { Gauge } from './Gauge'

interface Props {
  boss: BossView
  lead: UnitView
  preview?: ForecastView
  onOpen: () => void
}

const OPEN = 'Its Guard is broken. Everything you have, now!'
const reach = (percent: number) => ({ transform: `scaleX(${percent / 100})` })

function Health({ boss, lead, preview }: Omit<Props, 'onOpen'>) {
  const { gates = [], ghost = null } = boss.sleeper ?? {}
  const share = percentOf(lead.hp, lead.maxHp)
  const left = preview ? percentOf(lead.hp - Math.max(0, preview.damage - lead.barrier), lead.maxHp) : share
  return (
    <span className="boss-health" role="meter" aria-label={`${lead.name} HP`} aria-valuemin={0} aria-valuemax={lead.maxHp} aria-valuenow={lead.hp}>
      <i className="boss-health-lag" style={reach(share)} />
      {ghost !== null && ghost > lead.hp && <i className="boss-health-ghost" style={reach(percentOf(ghost, lead.maxHp))} />}
      {preview && <i className="hp-loss" style={reach(share)} />}
      <i className="boss-health-fill" style={reach(left)} />
      {lead.barrier > 0 && <i className="boss-health-barrier" style={reach(percentOf(lead.barrier, lead.maxHp))} />}
      {gates.map((gate, i) => <b key={gate} className="boss-gate" data-passed={boss.phase > i + 1} style={{ left: `${gate * 100}%` }} />)}
    </span>
  )
}

const MarkIcon = ({ mark }: { mark: BossMark }) => <img src={sleeperIcon(mark.icon)} alt={mark.text} title={mark.text} width={24} height={24} />

// Name, Guard, and health with its gates
export function BossBar({ boss, lead, preview, onOpen }: Props) {
  const { phaseName = '' } = boss.sleeper ?? {}
  return (
    <button type="button" className="boss-bar" onClick={onOpen} data-testid="boss-bar">
      <span className="boss-bar-head">
        <strong>{lead.name}</strong>
        <GuardPips unit={lead} breaks={Boolean(preview?.breaks)} />
        <em key={phaseName}>{phaseName}</em>
        <span className="boss-bar-weak" title={`Weak to ${lead.weakTo.join(', ')}`}>
          <small>Weak</small>
          {lead.weakTo.map((element) => <img key={element} src={elementIcon(element)} alt={element} width={16} height={16} />)}
        </span>
        <img className="boss-bar-more" src={uiIcon('scroll')} alt="Read its rule" width={24} height={24} />
      </span>
      <Health boss={boss} lead={lead} preview={preview} />
    </button>
  )
}

// The one thing to know now
export function BossNotice({ boss, lead }: Pick<Props, 'boss' | 'lead'>) {
  // Others hang over somebody on the stage, or over the rope
  const own = (boss.sleeper?.marks ?? []).filter(({ unit, place }) => place === undefined && (!unit || unit === lead.id))
  return (
    <div className="boss-foot" data-testid="boss-notice">
      <p className="boss-notice" key={boss.notice}>
        {own.map((mark, i) => <MarkIcon key={i} mark={mark} />)}
        <span>{lead.broken ? OPEN : boss.notice}</span>
      </p>
      {boss.gauge && <Gauge gauge={boss.gauge} />}
      <Marks unit={lead} limit={3} />
    </div>
  )
}
