import type { ReactNode } from 'react'
import { audio } from '../../../audio/AudioManager'
import { elementIcon, roleIcon, uiIcon } from '../../../lib/art'
import { ELEMENTS, ROLES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { StirringMark } from '../evolution/StirringMark'
import { RarityMark } from '../RarityMark'
import { RARITY_NAMES, TIERS } from '../rarity'
import { TALENT_IDS, TALENTS } from '../talents'
import type { FilterChange, RosterFilters } from '../useRosterParams'
import type { Offers } from '../useShelf'
import { titled, wordFor } from './filterWords'

export interface PicksProps {
  filters: RosterFilters
  offers: Offers
  onChange: (change: FilterChange) => void
  // With what they can do, and how rare they are
  whole?: boolean
}

interface PickProps { on: boolean; name: string; wide?: boolean; testId: string; onTurn: () => void; children?: ReactNode }

const Pick = ({ on, name, wide = false, testId, onTurn, children }: PickProps) => (
  <button type="button" className={`roost-pick${wide ? ' roost-pick-wide' : ''}`} aria-pressed={on} aria-label={name} title={wide ? undefined : name} onClick={onTurn} data-testid={testId}>
    {children}
    {wide ? name : <span className="roost-pick-word">{name}</span>}
  </button>
)
const Row = ({ label, testId, children }: { label: string; testId?: string; children: ReactNode }) => (
  <div className="roost-picks-row" role="group" aria-label={label} data-testid={testId}>{children}</div>
)

type Switch = 'fits' | 'strong' | 'ready' | 'team'
const SWITCHES: Record<Switch, ReactNode> = {
  fits: <Icon src={uiIcon('plus')} />, strong: <Icon src={uiIcon('target')} />, ready: <StirringMark state="ready" />, team: <Icon src={uiIcon('flag')} />,
}

// Every filter except the search, in a row or in a sheet
export function Picks({ filters, offers, onChange, whole = false }: PicksProps) {
  // The same one again takes it away
  const turn = <Name extends 'role' | 'element' | 'talent' | 'tier' | Switch>(name: Name, value: string) => () => {
    audio.play('select')
    onChange({ [name]: String(filters[name]) === value || filters[name] === true ? '' : value })
  }
  const switches: Switch[] = [...(offers.fitting ? ['fits' as const] : []), ...(offers.fighting ? ['strong' as const] : []), ...(offers.evolving ? ['ready' as const] : []), ...(whole && offers.teaming ? ['team' as const] : [])]
  return (
    <div className="roost-picks">
      <Row label="Role" testId="roster-role">
        {ROLES.map((role) => <Pick key={role} on={filters.role === role} name={role} testId={`roster-role-${role}`} onTurn={turn('role', role)}><Icon src={roleIcon(role)} /></Pick>)}
      </Row>
      {whole && (
        <Row label="What it does" testId="roster-talent">
          {TALENT_IDS.map((id) => <Pick key={id} on={filters.talent === id} name={TALENTS[id].name} testId={`roster-talent-${id}`} onTurn={turn('talent', id)}><Icon src={TALENTS[id].icon} /></Pick>)}
        </Row>
      )}
      <Row label="Element" testId="roster-element">
        {ELEMENTS.map((element) => <Pick key={element} on={filters.element === element} name={titled(element)} testId={`roster-element-${element}`} onTurn={turn('element', element)}><Icon src={elementIcon(element)} /></Pick>)}
      </Row>
      {whole && (
        <Row label="Rarity" testId="roster-tier">
          {TIERS.map((tier) => (
            <button key={tier} type="button" className="roost-pick roost-pick-wide" aria-pressed={filters.tier === tier} aria-label={RARITY_NAMES[tier]} onClick={turn('tier', String(tier))} data-testid={`roster-tier-${tier}`}><RarityMark tier={tier} /></button>
          ))}
        </Row>
      )}
      {switches.length > 0 && (
        <Row label="Only show">
          {switches.map((name) => <Pick key={name} wide on={filters[name]} name={wordFor(name, filters)} testId={`roster-${name}`} onTurn={turn(name, '1')}>{SWITCHES[name]}</Pick>)}
        </Row>
      )}
    </div>
  )
}
