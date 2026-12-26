import type { ReactNode } from 'react'
import type { FriendRequestView, FriendView } from '@hollowtide/contracts'
import { Button } from '../../ui/Button'
import { Flag } from '../../ui/Flag'

const STATUS: Record<FriendView['status'], { lamp: string; text: string }> = {
  online: { lamp: 'here', text: 'Here now' }, dueling: { lamp: 'fight', text: 'In a duel' }, offline: { lamp: 'away', text: 'Away' },
}

export function FriendTag({ friend, canInvite, onInvite, onRemove }: { friend: FriendView; canInvite: boolean; onInvite: () => void; onRemove: () => void }) {
  const { username, title, flag, rating, trainerLevel, status } = friend
  const { lamp, text } = STATUS[status]
  return (
    <li className="name-tag" data-status={status} data-testid="friend">
      <img src={`/ring/lamp-${lamp}.png`} alt="" width={30} height={42} draggable={false} />
      <span className="name-about">
        <strong>{username} <Flag flag={flag} /></strong>
        <span className="name-status">{text}</span>
      </span>
      <span className="name-actions">
        <Button tone="green" size="small" disabled={!canInvite || status !== 'online'} aria-label={`Call ${username} to a duel`} onClick={onInvite} data-testid="friend-invite">Duel</Button>
        <Button weight="quiet" size="small" aria-label={`Remove ${username}`} title="Remove" onClick={onRemove} data-testid="friend-remove"><span className="name-cross" aria-hidden /></Button>
      </span>
      <span className="name-more">{title ?? 'Drifter'}, Lv {trainerLevel}, rating {rating}</span>
    </li>
  )
}

export function RequestTag({ request, note, children }: { request: FriendRequestView; note: string; children: ReactNode }) {
  return (
    <li className="name-tag" data-status="asked">
      <span className="name-about">
        <strong>{request.username}</strong>
        <span>{note}</span>
      </span>
      <span className="name-actions">{children}</span>
    </li>
  )
}
