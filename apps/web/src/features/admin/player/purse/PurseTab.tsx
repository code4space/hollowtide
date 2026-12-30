import { useState } from 'react'
import type { Balances, Resource } from '@hollowtide/contracts'
import type { AuditChange, Catalogue, PlayerSheet } from '@hollowtide/contracts/admin'
import { resourceIcon } from '../../../../lib/art'
import { counted } from '../../../../lib/counted'
import { Button } from '../../../../ui/Button'
import { Icon } from '../../../../ui/Icon'
import { QueryState } from '../../../../ui/states'
import { useChangeResourcesMutation, useGetCatalogueQuery, useSetExperienceMutation } from '../../api/officeApi'
import { useMay } from '../../api/self'
import { Stepper } from '../../parts/Controls'
import { DeedSheet } from '../../parts/DeedSheet'
import { Part } from '../Part'
import { Ledger } from './Ledger'

type Changes = Partial<Balances>
const GROUPS: [Catalogue['resources'][number]['group'], string][] = [['currency', 'Currencies'], ['searches', 'Searches and charms'], ['books', 'Training books'], ['keepsakes', 'Keepsakes'], ['food', 'Food'], ['gifts', 'Gifts']]
const STEPS: Partial<Record<Resource, number>> = { dust: 100, shard: 10 }

function ExperienceSheet({ sheet, most, onClose }: { sheet: PlayerSheet; most: number; onClose: () => void }) {
  const [setExperience] = useSetExperienceMutation()
  const [level, setLevel] = useState(sheet.level)
  const [exp, setExp] = useState(sheet.exp)
  const changes: AuditChange[] = [{ what: 'Level', before: sheet.level, after: level }, { what: 'Experience', before: sheet.exp, after: exp }].filter(({ before, after }) => before !== after)
  return (
    <DeedSheet
      title={`Level of ${sheet.username}`} action="Set it" onClose={onClose} changes={changes} ready={changes.length > 0}
      send={({ requestId, reason }) => setExperience({ player: sheet.id, requestId, reason, level, exp })}
    >
      <div className="adm-shape">
        <Stepper label="Level" value={level} min={1} max={most} onChange={(next) => { setLevel(next); setExp(next === sheet.level ? sheet.exp : 0) }} testId="exp-level" />
        <Stepper label="Experience in this level" value={exp} min={0} max={1_000_000} step={10} onChange={setExp} testId="exp-exp" />
      </div>
    </DeedSheet>
  )
}

function Purse({ sheet, catalogue: { resources, limits } }: { sheet: PlayerSheet; catalogue: Catalogue }) {
  const [change] = useChangeResourcesMutation()
  const [draft, setDraft] = useState<Changes>({})
  const [open, setOpen] = useState<'purse' | 'level' | null>(null)
  const grants = useMay()('players.grant')
  const wanted = resources.filter(({ id }) => draft[id])
  const changes = wanted.map(({ id, name }) => ({ what: name, before: sheet.balances[id], after: sheet.balances[id] + draft[id]! }))

  return (
    <>
      <Part
        title="What they own" testId="adm-purse" note={grants ? 'Set how much to add, or a number below zero to take.' : undefined}
        acts={grants && (
          <>
            <Button onClick={() => setOpen('level')} data-testid="level-open">Level and experience</Button>
            <Button weight="primary" disabled={!wanted.length} onClick={() => setOpen('purse')} data-testid="purse-open">{wanted.length ? `Check ${counted(wanted.length, 'change')}` : 'No changes yet'}</Button>
          </>
        )}
      >
        <div className="adm-purse">
          {GROUPS.map(([group, title]) => (
            <section key={group}>
              <h3>{title}</h3>
              <ul>
                {resources.filter((resource) => resource.group === group).map(({ id, name }) => (
                  <li key={id} data-on={Boolean(draft[id])}>
                    <Icon src={resourceIcon(id)} />
                    <span>{name}</span>
                    <strong data-testid={`own-${id}`}>{sheet.balances[id].toLocaleString('en')}</strong>
                    {grants && <Stepper quiet signed label={`Change ${name}`} value={draft[id] ?? 0} min={-Math.min(limits.amount, sheet.balances[id])} max={limits.amount} step={STEPS[id] ?? 1} onChange={(amount) => setDraft({ ...draft, [id]: amount })} testId={`change-${id}`} />}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Part>
      <Ledger player={sheet.id} resources={resources} />
      {open === 'level' && <ExperienceSheet sheet={sheet} most={limits.level} onClose={() => setOpen(null)} />}
      {open === 'purse' && (
        <DeedSheet
          title={`Purse of ${sheet.username}`} action="Change the purse" changes={changes} grave={wanted.some(({ id }) => draft[id]! < 0)} onClose={() => setOpen(null)}
          send={async ({ requestId, reason }) => {
            const answer = await change({ player: sheet.id, requestId, reason, changes: Object.fromEntries(wanted.map(({ id }) => [id, draft[id]!])) })
            if (!answer.error) setDraft({})
            return answer
          }}
        />
      )}
    </>
  )
}

export function PurseTab({ sheet }: { sheet: PlayerSheet }) {
  return <QueryState query={useGetCatalogueQuery()}>{(catalogue) => <Purse sheet={sheet} catalogue={catalogue} />}</QueryState>
}
