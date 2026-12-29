import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Place, Tide, TrackName } from '../audio/AudioManager'
import { PLACES } from '../audio/names'
import { useAmbience } from '../audio/useAmbience'
import { api } from '../api/endpoints'
import { useAppDispatch, useAppSelector } from '../app/store'
import { settingsChanged } from '../features/settings/settingsSlice'
import { menuIcon, sceneOf, uiIcon } from '../lib/art'
import { Button } from './Button'
import { Icon } from './Icon'
import { KeyHint } from './KeyCap'
import { Scene } from './Scene'
import { useTrack } from './useTrack'

interface Props {
  title: string
  children: ReactNode
  back?: string | null
  // Travels with the way back
  backState?: unknown
  testId: string
  hideTitle?: boolean
  // Picture in public/scenes, null when the screen paints its own
  scene?: string | null
  // Shows the scene without the dark veil
  clearScene?: boolean
  track?: TrackName
  // Where the air is not that of the track
  air?: Place
  // Heard in the air of the place
  tide?: Tide | null
}

const airOf = (track: TrackName) => PLACES.find((place): place is Place => place === track) ?? null

// Finishing the story brings the sea back
function useHarbour() {
  const { data } = api.endpoints.getPlayer.useQueryState()
  return data?.storyFinished ? 'harbor-tide' : 'harbor'
}

export function Screen({ title, children, back = '/', backState, testId, hideTitle, scene, clearScene = false, track = 'harbor', air, tide = null }: Props) {
  useTrack(track)
  useAmbience(air ?? airOf(track), { tide })
  const harbour = useHarbour()
  const muted = useAppSelector((state) => state.settings.muted)
  const dispatch = useAppDispatch()

  return (
    <div className="screen" data-testid={testId}>
      {scene !== null && <Scene src={sceneOf(scene ?? harbour)} clear={clearScene} />}
      <header className="topbar">
        <div>
          {back && (
            <Link className="btn btn-orange btn-back" to={back} state={backState} aria-keyshortcuts="Escape" data-back data-testid="nav-back">
              <Icon src={uiIcon('arrow')} className="flip" />
              <span className="btn-back-text">Back</span>
              <KeyHint name="Escape" />
            </Link>
          )}
        </div>
        <div>
          <h1 className={hideTitle ? 'sr-only' : 'sign'}>{title}</h1>
        </div>
        <nav className="topbar-group" aria-label="Game menu">
          <Button
            className="btn-icon"
            tone="dark"
            aria-pressed={!muted}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            onClick={() => dispatch(settingsChanged({ muted: !muted }))}
            data-testid="toggle-sound"
          >
            <Icon src={menuIcon(muted ? 'muted' : 'sound')} />
          </Button>
          <Link className="btn btn-dark btn-icon" to="/settings" aria-label="Settings" data-testid="nav-settings">
            <Icon src={menuIcon('settings')} />
          </Link>
        </nav>
      </header>
      <main className="screen-body">{children}</main>
    </div>
  )
}
