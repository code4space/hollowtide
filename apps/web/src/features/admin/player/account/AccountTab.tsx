import { useState } from 'react'
import type { BackupLine, PlayerSheet } from '@hollowtide/contracts/admin'
import { counted } from '../../../../lib/counted'
import { Button } from '../../../../ui/Button'
import { QueryState } from '../../../../ui/states'
import { useGetBackupsQuery, useResetPlayerMutation, useRestorePlayerMutation, useSignOutPlayerMutation } from '../../api/officeApi'
import { useMay } from '../../api/self'
import { Facts } from '../../parts/Controls'
import { DeedSheet } from '../../parts/DeedSheet'
import { Moment } from '../../parts/Moment'
import { STATUS_NAMES } from '../../parts/names'
import { Table } from '../../parts/Table'
import { Part } from '../Part'
import { RecoverySheet } from './RecoverySheet'
import { StatusSheet } from './StatusSheet'

type Open = 'suspended' | 'banned' | 'active' | 'signout' | 'recovery' | 'reset' | BackupLine | null

function untilWords({ status, statusUntil }: PlayerSheet) {
  if (status !== 'suspended') return STATUS_NAMES[status]
  return statusUntil ? <>Suspended until <Moment at={statusUntil} exact /></> : 'Suspended until further notice'
}

export function AccountTab({ sheet }: { sheet: PlayerSheet }) {
  const may = useMay()
  const [open, setOpen] = useState<Open>(null)
  const backups = useGetBackupsQuery(sheet.id)
  const [signOut] = useSignOutPlayerMutation()
  const [reset] = useResetPlayerMutation()
  const [restore] = useRestorePlayerMutation()
  const close = () => setOpen(null)
  const { recovery } = sheet

  return (
    <>
      <Part
        title="Status" testId="adm-account-status" note="Whoever is suspended or banned is signed out at once and reads why."
        acts={may('players.moderate') && (
          <>
            {sheet.status !== 'active' && <Button weight="primary" onClick={() => setOpen('active')} data-testid="status-active">{sheet.status === 'banned' ? 'Lift the ban' : 'Let them play again'}</Button>}
            {sheet.status !== 'banned' && <Button onClick={() => setOpen('suspended')} data-testid="status-suspended">{sheet.status === 'suspended' ? 'Change the suspension' : 'Suspend'}</Button>}
            {sheet.status !== 'banned' && <Button tone="red" onClick={() => setOpen('banned')} data-testid="status-banned">Ban</Button>}
          </>
        )}
      >
        <Facts facts={[['Status', untilWords(sheet)], ...(sheet.statusNote ? [['What the player reads', sheet.statusNote] as [string, string]] : []), ['Last log-in', <Moment key="login" at={sheet.lastLoginAt} exact />], ['Signed in on', counted(sheet.sessions, 'device')]]} />
      </Part>
      <Part
        title="Getting back in" note="There is no email address. A player who lost password and codes can only come back with a code from you."
        acts={(
          <>
            {may('players.moderate') && <Button onClick={() => setOpen('signout')} data-testid="signout-open">Sign out everywhere</Button>}
            {may('players.recover') && <Button onClick={() => setOpen('recovery')} data-testid="recovery-open">Give a reset code</Button>}
          </>
        )}
      >
        <Facts facts={[['Own recovery codes', `${recovery.left} of ${recovery.of} left${recovery.saved ? '' : ', never said to be kept'}`], ['Reset code from the office', recovery.officeCodeUntil ? <>Good until <Moment key="until" at={recovery.officeCodeUntil} exact /></> : 'None is open']]} />
      </Part>
      <Part
        title="Progress" testId="adm-reset" note="A reset keeps the account and its name, and stores a copy that you can bring back."
        acts={may('players.reset') && <Button tone="red" onClick={() => setOpen('reset')} data-testid="reset-open">Reset all progress</Button>}
      >
        <QueryState query={backups}>
          {(rows) => (
            <Table
              label="Stored copies" rows={rows} keyOf={({ id }) => id} empty="No copies yet. One is made before every reset."
              columns={[
                { id: 'at', label: 'Stored', lead: true, show: ({ at }) => <Moment at={at} exact /> },
                { id: 'level', label: 'Level', number: true, show: ({ level }) => level },
                { id: 'familiars', label: 'Familiars', number: true, show: ({ familiars }) => familiars },
                { id: 'admin', label: 'By', show: ({ admin }) => admin },
                { id: 'why', label: 'Reason', show: ({ reason }) => reason },
                ...(may('players.reset') ? [{ id: 'acts', label: 'Change', show: (line: BackupLine) => <Button size="small" onClick={() => setOpen(line)} data-testid="backup-restore">Bring back</Button> }] : []),
              ]}
            />
          )}
        </QueryState>
      </Part>
      {(open === 'active' || open === 'suspended' || open === 'banned') && <StatusSheet sheet={sheet} status={open} onClose={close} />}
      {open === 'recovery' && <RecoverySheet sheet={sheet} onClose={close} />}
      {open === 'signout' && (
        <DeedSheet title={`Sign ${sheet.username} out`} action="Sign out everywhere" onClose={close} send={({ requestId, reason }) => signOut({ player: sheet.id, requestId, reason })}>
          <p>Every device drops out now. The password stays the same.</p>
        </DeedSheet>
      )}
      {open === 'reset' && (
        <DeedSheet title={`Reset ${sheet.username}`} action="Reset all progress" grave confirm={sheet.username} onClose={close} send={(deed) => reset({ player: sheet.id, ...deed })}>
          <p>Level {sheet.level}, {counted(sheet.familiars, 'Familiar')}, all belongings, islands and records go. {sheet.username} begins on the beach again.</p>
          <p className="muted">A copy is stored first. The last ten are kept.</p>
        </DeedSheet>
      )}
      {open !== null && typeof open === 'object' && (
        <DeedSheet title={`Bring back a copy for ${sheet.username}`} action="Bring it back" grave confirm={sheet.username} onClose={close} send={(deed) => restore({ player: sheet.id, backup: open.id, ...deed })}>
          <p>Level {open.level} and {counted(open.familiars, 'Familiar')} from <Moment at={open.at} exact /> replace what the player has now.</p>
          <p className="muted">What they have now is stored as a copy too.</p>
        </DeedSheet>
      )}
    </>
  )
}
