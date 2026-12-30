import { useState } from 'react'
import type { AdminRole, SetupIssued, StaffLine } from '@hollowtide/contracts/admin'
import { uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Field } from '../../../ui/Field'
import { QueryState } from '../../../ui/states'
import { useAddStaffMutation, useEditStaffMutation, useGetStaffQuery, useRenewStaffMutation } from '../api/officeApi'
import { CodeSheet } from '../parts/CodeSheet'
import { Select } from '../parts/Controls'
import { DeedSheet } from '../parts/DeedSheet'
import { Moment } from '../parts/Moment'
import { ROLE_NAMES, ROLE_TEXTS } from '../parts/names'
import { PageHead } from '../parts/PageHead'
import { Section } from '../parts/Section'
import { Table } from '../parts/Table'

const ROLES = Object.keys(ROLE_NAMES) as AdminRole[]
const ROLE_OPTIONS = ROLES.map((value) => ({ value, label: ROLE_NAMES[value] }))
type Open = { sheet: 'add' } | { sheet: 'role' | 'active' | 'code'; line: StaffLine } | null

function AddSheet({ onClose, onDone }: { onClose: () => void; onDone: (issued: SetupIssued) => void }) {
  const [add] = useAddStaffMutation()
  const [name, setName] = useState('')
  const [role, setRole] = useState<AdminRole>('support')
  return (
    <DeedSheet title="Invite somebody" action="Invite" onClose={onClose} onDone={onDone} ready={name.trim().length > 1} send={({ requestId, reason }) => add({ requestId, reason, name: name.trim(), role })}>
      <Field name="name" label="Name" value={name} maxLength={30} autoComplete="off" onChange={(event) => setName(event.target.value)} testId="staff-name" />
      <Select label="Role" value={role} options={ROLE_OPTIONS} onChange={setRole} testId="staff-role" />
      <p className="muted">{ROLE_TEXTS[role]}</p>
    </DeedSheet>
  )
}

function RoleSheet({ line, onClose }: { line: StaffLine; onClose: () => void }) {
  const [edit] = useEditStaffMutation()
  const [role, setRole] = useState(line.role)
  return (
    <DeedSheet
      title={`Role of ${line.name}`} action="Change the role" onClose={onClose} ready={role !== line.role} changes={role === line.role ? [] : [{ what: 'Role', before: ROLE_NAMES[line.role], after: ROLE_NAMES[role] }]}
      send={({ requestId, reason }) => edit({ id: line.id, requestId, reason, role, active: line.active })}
    >
      <Select label="Role" value={role} options={ROLE_OPTIONS} onChange={setRole} testId="staff-role" />
      <p className="muted">{ROLE_TEXTS[role]}</p>
    </DeedSheet>
  )
}

function ActiveSheet({ line, onClose }: { line: StaffLine; onClose: () => void }) {
  const [edit] = useEditStaffMutation()
  return (
    <DeedSheet
      title={line.active ? `Lock ${line.name} out` : `Let ${line.name} back in`} action={line.active ? 'Lock out' : 'Let back in'} grave={line.active} onClose={onClose}
      send={({ requestId, reason }) => edit({ id: line.id, requestId, reason, role: line.role, active: !line.active })}
    >
      <p>{line.active ? 'Their session ends now, and they cannot sign in any more. Their entries in the records stay.' : 'They can sign in again with the password they had.'}</p>
    </DeedSheet>
  )
}

function CodeRequest({ line, onClose, onDone }: { line: StaffLine; onClose: () => void; onDone: (issued: SetupIssued) => void }) {
  const [renew] = useRenewStaffMutation()
  return (
    <DeedSheet title={`New setup code for ${line.name}`} action="Make a code" onClose={onClose} onDone={onDone} send={({ requestId, reason }) => renew({ id: line.id, requestId, reason })}>
      <p>With it {line.name} chooses a new password. The old one stops working now, and {line.name} is signed out.</p>
    </DeedSheet>
  )
}

const stateOf = ({ active, ready }: StaffLine) => (!active ? 'Locked out' : ready ? 'Active' : 'Has not set a password yet')

export function StaffPage() {
  const query = useGetStaffQuery()
  const [open, setOpen] = useState<Open>(null)
  const [issued, setIssued] = useState<SetupIssued | null>(null)
  const close = () => setOpen(null)
  const show = (code: SetupIssued) => { close(); setIssued(code) }

  return (
    <>
      <PageHead title="Staff" note="The people who may enter this office. None of them needs a player account, and no player can become one of them."><Button weight="primary" icon={uiIcon('plus')} onClick={() => setOpen({ sheet: 'add' })} data-testid="staff-add">Invite somebody</Button></PageHead>
      <QueryState query={query}>
        {(rows) => (
          <section className="pixel panel adm-section">
            <Table
              label="Staff" rows={rows} keyOf={({ id }) => id} empty="Nobody yet." testId="staff-table"
              columns={[
                { id: 'name', label: 'Name', lead: true, show: ({ name, self }) => <strong>{name}{self && <span className="muted"> (you)</span>}</strong> },
                { id: 'role', label: 'Role', show: ({ role }) => ROLE_NAMES[role] },
                { id: 'state', label: 'State', show: stateOf },
                { id: 'login', label: 'Last sign-in', show: ({ lastLoginAt }) => <Moment at={lastLoginAt} /> },
                { id: 'since', label: 'Since', show: ({ createdAt }) => <Moment at={createdAt} exact /> },
                {
                  id: 'acts', label: 'Change', show: (line) => (line.self ? <span className="muted">Use "Password" for yours</span> : (
                    <span className="adm-acts">
                      <Button size="small" onClick={() => setOpen({ sheet: 'role', line })} aria-label={`Role of ${line.name}`} data-testid="staff-role-open">Role</Button>
                      <Button size="small" onClick={() => setOpen({ sheet: 'code', line })} aria-label={`Setup code for ${line.name}`} data-testid="staff-code">Setup code</Button>
                      <Button size="small" tone={line.active ? 'red' : 'white'} onClick={() => setOpen({ sheet: 'active', line })} aria-label={`${line.active ? 'Lock out' : 'Let in'} ${line.name}`} data-testid="staff-active">{line.active ? 'Lock out' : 'Let in'}</Button>
                    </span>
                  )),
                },
              ]}
            />
          </section>
        )}
      </QueryState>
      <Section title="What each role may do" icon={uiIcon('keys')}><dl className="adm-facts">{ROLES.map((role) => <div key={role}><dt>{ROLE_NAMES[role]}</dt><dd>{ROLE_TEXTS[role]}</dd></div>)}</dl></Section>
      {open?.sheet === 'add' && <AddSheet onClose={close} onDone={show} />}
      {open?.sheet === 'role' && <RoleSheet line={open.line} onClose={close} />}
      {open?.sheet === 'active' && <ActiveSheet line={open.line} onClose={close} />}
      {open?.sheet === 'code' && <CodeRequest line={open.line} onClose={close} onDone={show} />}
      {issued && <CodeSheet title={`Setup code for ${issued.name}`} code={issued.code} until={issued.until} onClose={() => setIssued(null)} text={`${issued.name} opens /admin/setup on this site, types the code and chooses a password.`} />}
    </>
  )
}
