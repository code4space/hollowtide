import { useState } from 'react'
import type { FriendsView, FriendView } from '@hollowtide/contracts'
import { useAcceptFriendMutation, useRemoveFriendMutation } from '../../api/endpoints'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { ErrorAlert } from '../../ui/states'
import { FriendTag, RequestTag } from './FriendTag'
import type { LobbyActions } from './useDuelLobby'

const NEAREST: Record<FriendView['status'], number> = { online: 0, dueling: 1, offline: 2 }

export interface NamesProps {
  ready: boolean
  team: string[]
  actions: LobbyActions
}

export function FriendNames({ view: { friends, received, sent }, ready, team, actions }: NamesProps & { view: FriendsView }) {
  const [accept, accepting] = useAcceptFriendMutation()
  const [remove, removing] = useRemoveFriendMutation()
  const [parting, setParting] = useState<FriendView | null>(null)
  const busy = accepting.isLoading || removing.isLoading
  const ordered = [...friends].sort((a, b) => NEAREST[a.status] - NEAREST[b.status])

  return (
    <>
      <ErrorAlert error={accepting.error ?? removing.error} />
      {received.length > 0 && (
        <ul className="name-list" aria-label="Requests for you" data-testid="friend-requests">
          {received.map((request) => (
            <RequestTag key={request.id} request={request} note="wants to be your friend">
              <Button tone="green" size="small" disabled={busy} onClick={() => accept(request.id)} data-testid="friend-accept">Accept</Button>
              <Button size="small" disabled={busy} onClick={() => remove(request.id)} data-testid="friend-decline">Decline</Button>
            </RequestTag>
          ))}
        </ul>
      )}
      {friends.length > 0 ? (
        <ul className="name-list" aria-label="Your friends">
          {ordered.map((friend) => (
            <FriendTag
              key={friend.id}
              friend={friend}
              canInvite={ready}
              onInvite={() => void actions.run(actions.invite({ creatureIds: team, friendshipId: friend.id }))}
              onRemove={() => setParting(friend)}
            />
          ))}
        </ul>
      ) : (
        <p className="name-none" data-testid="no-friends">Nobody here yet. Add someone you know by their name.</p>
      )}
      {sent.length > 0 && (
        <ul className="name-list" aria-label="Requests you sent">
          {sent.map((request) => (
            <RequestTag key={request.id} request={request} note="has not answered yet">
              <Button size="small" disabled={busy} aria-label={`Take back the request to ${request.username}`} onClick={() => remove(request.id)}>Take back</Button>
            </RequestTag>
          ))}
        </ul>
      )}
      {parting && (
        <Modal title={`Remove ${parting.username}?`} onClose={() => setParting(null)}>
          <p>You both disappear from each other's list. You can ask again later.</p>
          <Button
            tone="red"
            onClick={() => {
              void remove(parting.id)
              setParting(null)
            }}
            data-testid="friend-remove-confirm"
          >
            Remove friend
          </Button>
        </Modal>
      )}
    </>
  )
}
