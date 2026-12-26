import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useDeclineCallMutation, useGetLobbyQuery } from '../../api/endpoints'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { menuIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Flag } from '../../ui/Flag'
import { Icon } from '../../ui/Icon'
import { isRunning, lineChanged } from './duelSlice'
import './notices.css'

// Screens that must not be covered
const BUSY = ['/battle', '/duel', '/duel/battle']
// These say it themselves
const TOLD = ['/', '/duel', '/duel/battle']

export function DuelNotices() {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const { line, view } = useAppSelector((state) => state.duel)
  const calls = useGetLobbyQuery().data?.calls ?? []
  const [decline] = useDeclineCallMutation()
  const rung = useRef(0)
  const running = isRunning(view)

  useEffect(() => {
    if (calls.length > rung.current) audio.play('notify')
    rung.current = calls.length
  }, [calls.length])

  return (
    <div className="notices" role="status">
      {line === 'replaced' && (
        <div className="pixel night notice" data-testid="notice-replaced">
          <p>The game is open in too many tabs, so this one stopped listening for duels.</p>
          <Button tone="yellow" onClick={() => dispatch(lineChanged('connecting'))}>Use this tab</Button>
        </div>
      )}
      {running && !TOLD.includes(pathname) && (
        <div className="pixel night notice" data-testid="notice-duel">
          <Icon src={menuIcon('duel')} size={32} />
          <p>Your duel with <strong>{view.opponent.username}</strong> goes on without you.</p>
          <Link className="btn btn-yellow" to="/duel/battle">Return</Link>
        </div>
      )}
      {!running && !BUSY.includes(pathname) && calls.map(({ id, from }) => (
        <div key={id} className="pixel night notice" data-testid="notice-call">
          <Icon src={menuIcon('duel')} size={32} />
          <p><Flag flag={from.flag} /> <strong>{from.username}</strong> calls you to a duel.</p>
          <Link className="btn btn-yellow" to="/duel" onClick={() => audio.play('click')}>Answer</Link>
          <Button tone="dark" onClick={() => decline(id)}>Decline</Button>
        </div>
      ))}
    </div>
  )
}
