import { useState } from 'react'
import { useCodesSavedMutation, useGetPlayerQuery } from '../../api/endpoints'
import { codesPutAway } from '../../api/session'
import { useAppDispatch } from '../../app/store'
import { sceneOf, uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { CodeList } from '../../ui/CodeList'
import { Panel } from '../../ui/Panel'
import { Scene } from '../../ui/Scene'
import { SectionTitle } from '../../ui/SectionTitle'
import '../../app/app.css'
import './auth.css'

// Between registering and the beach, the only time the codes can be read
export default function KeepCodes({ codes }: { codes: readonly string[] }) {
  const { data: player } = useGetPlayerQuery()
  const [kept, setKept] = useState(false)
  const [markSaved] = useCodesSavedMutation()
  const dispatch = useAppDispatch()

  function goOn() {
    if (kept) void markSaved()
    dispatch(codesPutAway())
  }

  return (
    <div className="screen" data-testid="screen-codes">
      <Scene src={sceneOf('harbor')} />
      <main className="screen-body codeslip-room">
        <Panel as="section" className="codeslip">
          <SectionTitle icon={uiIcon('lock')}>Keep these codes safe</SectionTitle>
          <p>Hollowtide does not know your email address, so nobody can send you a new password. If you ever forget yours, one of these codes lets you choose a new one. Each works once.</p>
          <CodeList username={player?.username ?? 'player'} codes={codes} />
          <p className="alert">If you lose your password and all of these codes, you can lose your account and every Familiar in it for good.</p>
          <label className="tick">
            <input type="checkbox" checked={kept} onChange={(event) => setKept(event.target.checked)} data-testid="codes-kept" />
            I wrote them down or saved them
          </label>
          <div className="codeslip-ways">
            <Button weight="primary" size="big" disabled={!kept} onClick={goOn} data-testid="codes-done">Go to the beach</Button>
            {!kept && <Button weight="quiet" onClick={goOn} data-testid="codes-later">Not now</Button>}
          </div>
          {!kept && <p className="muted">They are not shown again, but you can get new ones in Settings.</p>}
        </Panel>
      </main>
    </div>
  )
}
