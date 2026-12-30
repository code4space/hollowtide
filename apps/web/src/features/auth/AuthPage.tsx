import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useAppSelector } from '../../app/store'
import { useBack } from '../../input'
import { Button } from '../../ui/Button'
import { TabPanel, Tabs } from '../../ui/Tabs'
import { useTrack } from '../../ui/useTrack'
import { AuthForm, type Mode } from './AuthForm'
import { hasSailedBefore } from './sailor'
import { Title } from './scene/Title'
import { Backdrop } from '../../stage/Backdrop'
import { useStage } from '../../stage/useStage'
import '../../app/app.css'
import './auth.css'

const TABS = [
  { id: 'login', label: 'Log in', testId: 'auth-tab-login' },
  { id: 'register', label: 'Register', testId: 'auth-tab-register' },
] as const
// The same condition gives it its size in auth.css
const ROOM_FOR_LOGO = '(min-width: 1200px) and (min-height: 640px), (min-width: 760px) and (max-aspect-ratio: 1/1)'
const DUSK = ['#141a45', '#bf6a92', '#2b356c'] as const

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const notice = useAppSelector((state) => state.session.notice)
  const [open, setOpen] = useState(() => hasSailedBefore() || notice !== null)
  const [username, setUsername] = useState('')
  const slip = useRef<HTMLElement>(null)
  const call = useRef<HTMLDivElement>(null)
  const asked = useRef(false)
  const { canvas, play, view } = useStage(Title.open)
  useTrack('title')

  // Focus follows whoever pressed the button
  useEffect(() => {
    if (!asked.current) return
    asked.current = false
    const next = open ? slip.current?.querySelector('input') : call.current?.querySelector('button')
    next?.focus()
  }, [open])

  function turn(to: boolean, next: Mode = mode) {
    asked.current = true
    setMode(next)
    setOpen(to)
  }
  useBack(open ? () => (mode === 'recover' ? turn(true, 'login') : turn(false)) : null)

  const follow = ({ clientX, pointerType }: PointerEvent) => {
    if (pointerType === 'mouse') play?.point((clientX / window.innerWidth) * 2 - 1)
  }

  return (
    <main className="gate" data-testid="screen-auth" data-open={open} onPointerMove={follow}>
      <Backdrop canvas={canvas} view={view} ready={play !== null} colors={DUSK} />
      <h1 className="gate-title">
        <picture>
          <source media={ROOM_FOR_LOGO} srcSet="/icons/logo.png" />
          <img src="/icons/logo-small.png" alt="Hollowtide" draggable={false} />
        </picture>
      </h1>
      <p className="gate-line pill">The tide stopped eleven days ago.</p>

      {!open && (
        <div className="gate-call" ref={call}>
          <Button weight="primary" size="big" onClick={() => turn(true, 'register')} data-focus-first data-testid="auth-tab-register">
            Set sail
          </Button>
          <Button tone="dark" onClick={() => turn(true, 'login')} data-testid="auth-tab-login">
            I have sailed before
          </Button>
        </div>
      )}

      {/* Always there, so password managers find it */}
      <section className="gate-slip" aria-label="Account" ref={slip} onFocus={() => setOpen(true)} onInput={() => setOpen(true)}>
        {open && mode !== 'recover' && <Tabs label="Account" name="auth" items={TABS} open={mode} onOpen={setMode} />}
        <TabPanel name="auth" open={mode} className="pixel panel">
          {mode === 'recover' && <h2>A new password</h2>}
          {notice && mode === 'login' && <p className="alert" role="alert" data-testid="auth-notice">{notice}</p>}
          <AuthForm key={mode} mode={mode} username={username} onUsername={setUsername} tucked={!open} onMode={(next) => turn(true, next)} />
        </TabPanel>
      </section>
      <p className="gate-credit pill">Designed and created by William</p>
    </main>
  )
}
