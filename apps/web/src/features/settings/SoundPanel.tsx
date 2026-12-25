import { useAppDispatch, useAppSelector } from '../../app/store'
import { audio } from '../../audio/AudioManager'
import { menuIcon, uiIcon } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Panel } from '../../ui/Panel'
import { SectionTitle } from '../../ui/SectionTitle'
import { settingsChanged } from './settingsSlice'
import { SoundChannel } from './SoundChannel'

export function SoundPanel() {
  const settings = useAppSelector((state) => state.settings)
  const dispatch = useAppDispatch()
  const change = (next: Parameters<typeof settingsChanged>[0]) => dispatch(settingsChanged(next))

  return (
    <Panel as="section">
      <SectionTitle icon={uiIcon('note')}>Sound</SectionTitle>
      {settings.muted && (
        <p className="settings-muted" role="status">
          Everything is muted.
          <Button size="small" icon={menuIcon('sound')} onClick={() => change({ muted: false })} data-testid="setting-unmute">
            Unmute
          </Button>
        </p>
      )}
      <SoundChannel
        label="Music"
        id="music"
        on={settings.musicOn}
        volume={settings.musicVolume}
        onToggle={(musicOn) => change({ musicOn })}
        onVolume={(musicVolume) => change({ musicVolume })}
      />
      <SoundChannel
        label="Sound effects"
        id="sfx"
        on={settings.sfxOn}
        volume={settings.sfxVolume}
        onToggle={(sfxOn) => change({ sfxOn })}
        onVolume={(sfxVolume) => change({ sfxVolume })}
        onRelease={() => audio.play('select')}
      />
      <SoundChannel
        label="Surroundings"
        id="ambience"
        on={settings.ambienceOn}
        volume={settings.ambienceVolume}
        onToggle={(ambienceOn) => change({ ambienceOn })}
        onVolume={(ambienceVolume) => change({ ambienceVolume })}
      />
    </Panel>
  )
}
