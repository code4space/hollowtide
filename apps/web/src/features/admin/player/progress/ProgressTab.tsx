import { useState, type ReactNode } from 'react'
import type { AuditChange, Catalogue, PlayerSheet, Unlock } from '@hollowtide/contracts/admin'
import { Button } from '../../../../ui/Button'
import { QueryState } from '../../../../ui/states'
import { useGetCatalogueQuery, useUnlockMutation } from '../../api/officeApi'
import { useMay } from '../../api/self'
import { Select, Stepper } from '../../parts/Controls'
import { DeedSheet } from '../../parts/DeedSheet'
import { Part } from '../Part'

interface Plan { title: string; note: ReactNode; unlock: Unlock; changes?: AuditChange[]; grave?: boolean }
const DEPTHS = [{ value: 0, label: 'Not calmed yet' }, { value: 1, label: 'Depth 1' }, { value: 2, label: 'Depth 2' }, { value: 3, label: 'Depth 3' }] as const

function NumberRow({ label, note, value, min, max, may, onSet, testId }: { label: string; note: string; value: number; min: number; max: number; may: boolean; onSet: (value: number) => void; testId: string }) {
  const [draft, setDraft] = useState(value)
  return (
    <li>
      <div><strong>{label}</strong><small>{note}</small></div>
      {may ? <><Stepper quiet label={label} value={draft} min={min} max={max} onChange={setDraft} testId={testId} /><Button size="small" disabled={draft === value} onClick={() => onSet(draft)} data-testid={`${testId}-set`}>Set</Button></> : <strong>{value}</strong>}
    </li>
  )
}

function Progress({ sheet, limits }: { sheet: PlayerSheet; limits: Catalogue['limits'] }) {
  const may = useMay()('players.unlock')
  const [unlock] = useUnlockMutation()
  const [plan, setPlan] = useState<Plan | null>(null)
  const stepName = (step: number) => (step >= sheet.guide.of ? 'The end' : `Step ${step + 1}`)

  return (
    <>
      <Part title="Islands" testId="adm-islands" note="Finishing an island opens the next one and all its camps. Its fights and first rewards stay to be earned.">
        <ul className="adm-rows">
          {sheet.islands.map(({ id, name, cleared, of, finished, camps }) => (
            <li key={id} data-testid={`island-${id}`}>
              <div><strong>{name}</strong><small>{finished ? 'Finished' : cleared ? `${cleared} of ${of} places` : 'Not visited yet'}</small></div>
              {may && (
                <span className="adm-acts">
                  {!finished && <Button size="small" onClick={() => setPlan({ title: `Finish ${name}`, note: `${name} counts as finished, and what lies behind it opens.`, unlock: { kind: 'island', id, to: 'finished' } })} data-testid="island-finish">Finish</Button>}
                  {!finished && camps.filter(({ reached }) => !reached).map((camp) => (
                    <Button key={camp.id} size="small" onClick={() => setPlan({ title: `Open ${camp.name}`, note: `Trips on ${name} can start from this camp.`, unlock: { kind: 'camp', id, camp: camp.id } })}>Open {camp.name}</Button>
                  ))}
                  {(finished || cleared > 0) && <Button size="small" tone="red" onClick={() => setPlan({ title: `Close ${name} again`, note: `Everything cleared on ${name} is forgotten. Rewards already earned stay.`, unlock: { kind: 'island', id, to: 'untouched' }, grave: true })} data-testid="island-close">Start over</Button>}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Part>
      <Part title="Sleepers" note="The depth that was calmed last. The next one opens with it.">
        <ul className="adm-rows">
          {sheet.sleepers.map(({ id, name, depth, wins, tries }) => (
            <li key={id}>
              <div><strong>{name}</strong><small>{tries ? `${wins} of ${tries} tries won` : 'Never tried'}</small></div>
              <Select quiet label={`Depth of ${name}`} value={depth} options={DEPTHS} disabled={!may} testId={`sleeper-${id}`} onChange={(to) => setPlan({ title: `${name}: ${DEPTHS[to as 0 | 1 | 2 | 3].label.toLowerCase()}`, note: 'No reward is paid out for it.', unlock: { kind: 'sleeper', id, depth: to as 0 | 1 | 2 | 3 }, changes: [{ what: 'Depth', before: depth, after: to }], grave: to < depth })} />
            </li>
          ))}
        </ul>
      </Part>
      <Part title="Guide, Spire and mill">
        <ul className="adm-rows">
          <li>
            <div><strong>Guide</strong><small>{sheet.guide.title ?? 'All lessons are done'}</small></div>
            {may ? <Select quiet label="Step of the guide" value={sheet.guide.step} options={Array.from({ length: sheet.guide.of + 1 }, (_, step) => ({ value: step, label: stepName(step) }))} testId="guide-step" onChange={(step) => setPlan({ title: 'Move the guide', note: 'Every place the earlier lessons open is open then.', unlock: { kind: 'guide', step }, changes: [{ what: 'Guide', before: stepName(sheet.guide.step), after: stepName(step) }], grave: step < sheet.guide.step })} /> : <strong>{stepName(sheet.guide.step)}</strong>}
          </li>
          <NumberRow key={`spire-${sheet.towerBest}`} label="Best floor of the Spire" note="Climbs may start higher up with it" value={sheet.towerBest} min={0} max={limits.spire} may={may} testId="spire" onSet={(floor) => setPlan({ title: 'Best floor of the Spire', note: 'No reward is paid out for the floors in between.', unlock: { kind: 'spire', floor }, changes: [{ what: 'Best floor', before: sheet.towerBest, after: floor }], grave: floor < sheet.towerBest })} />
          <NumberRow key={`mill-${sheet.millLevel}`} label="Tide Mill" note="Its level decides how much a shift brings" value={sheet.millLevel} min={1} max={limits.millLevel} may={may} testId="mill" onSet={(level) => setPlan({ title: 'Level of the Tide Mill', note: 'It costs the player nothing.', unlock: { kind: 'mill', level }, changes: [{ what: 'Level', before: sheet.millLevel, after: level }], grave: level < sheet.millLevel })} />
        </ul>
      </Part>
      <Part title="Places" note="Open a place ahead of time. The game itself keeps what it has opened.">
        <ul className="adm-rows adm-places">
          {sheet.features.map(({ id, name, open, granted, opensWith }) => (
            <li key={id} data-testid={`feature-${id}`}>
              <div><strong>{name}</strong><small>{granted ? 'Opened by the office' : open ? 'Open' : opensWith}</small></div>
              {may && !open && <Button size="small" onClick={() => setPlan({ title: `Open ${name}`, note: `${sheet.username} can go there at once.`, unlock: { kind: 'feature', id, open: true } })} data-testid="feature-open">Open</Button>}
              {may && granted && <Button size="small" tone="red" onClick={() => setPlan({ title: `Take back ${name}`, note: 'It opens again when the game says so.', unlock: { kind: 'feature', id, open: false }, grave: true })} data-testid="feature-close">Take back</Button>}
            </li>
          ))}
        </ul>
      </Part>
      {plan && (
        <DeedSheet title={plan.title} action={plan.grave ? 'Do it anyway' : 'Do it'} grave={plan.grave} changes={plan.changes} onClose={() => setPlan(null)} send={({ requestId, reason }) => unlock({ player: sheet.id, requestId, reason, unlock: plan.unlock })}>
          <p>{plan.note}</p>
        </DeedSheet>
      )}
    </>
  )
}

export function ProgressTab({ sheet }: { sheet: PlayerSheet }) {
  return <QueryState query={useGetCatalogueQuery()}>{({ limits }) => <Progress sheet={sheet} limits={limits} />}</QueryState>
}
