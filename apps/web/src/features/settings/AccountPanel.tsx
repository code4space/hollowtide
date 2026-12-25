import { useGetPlayerQuery, useLogoutMutation } from '../../api/endpoints'
import { Button } from '../../ui/Button'
import { Medal } from '../../ui/Medal'
import { Panel } from '../../ui/Panel'

export function AccountPanel() {
  const { data: player } = useGetPlayerQuery()
  const [logout, { isLoading }] = useLogoutMutation()

  return (
    <Panel as="section" material="night" className="account">
      {player && <Medal value={player.trainerLevel} size="big" />}
      <div className="account-who">
        <h2>{player?.username ?? 'Account'}</h2>
        <p className="muted">{player?.title ?? 'Drifter'}</p>
      </div>
      <Button tone="red" disabled={isLoading} onClick={() => logout()} data-testid="logout">
        Log out
      </Button>
    </Panel>
  )
}
