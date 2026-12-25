import { useState, type FormEvent } from 'react'
import { useAddFriendMutation, useGetFriendsQuery } from '../../api/endpoints'
import { Button } from '../../ui/Button'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { FriendNames, type NamesProps } from './FriendNames'
import './names.css'

export function FriendsBoard(props: NamesProps) {
  const query = useGetFriendsQuery(undefined, { refetchOnMountOrArgChange: true })
  const [add, adding] = useAddFriendMutation()
  const [name, setName] = useState('')
  const friends = query.data?.friends ?? []
  const ashore = friends.filter(({ status }) => status !== 'offline').length

  async function submit(event: FormEvent) {
    event.preventDefault()
    if ((await add(name)).data) setName('')
  }

  return (
    <section className="names-board" aria-labelledby="friends-title">
      <h2 id="friends-title">Friends {friends.length > 0 && <small>{ashore} of {friends.length} ashore</small>}</h2>
      <QueryState query={query} skeleton={<Skeleton height={56} count={2} />}>
        {(view) => <FriendNames view={view} {...props} />}
      </QueryState>
      <form className="names-add" onSubmit={submit}>
        <label className="field">
          Add by name
          <input value={name} onChange={(event) => setName(event.target.value.trim())} maxLength={20} autoComplete="off" spellCheck={false} data-testid="friend-name" />
        </label>
        <Button type="submit" disabled={name.length < 3 || adding.isLoading} data-testid="friend-add">Ask</Button>
      </form>
      <ErrorAlert error={adding.error} />
    </section>
  )
}
