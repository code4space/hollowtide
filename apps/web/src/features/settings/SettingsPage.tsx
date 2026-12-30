import { KeyList } from '../../input/KeyList'
import { uiIcon } from '../../lib/art'
import { Panel } from '../../ui/Panel'
import { Screen } from '../../ui/Screen'
import { SectionTitle } from '../../ui/SectionTitle'
import { AccountPanel } from './AccountPanel'
import { MovementPanel } from './MovementPanel'
import { SafetyPanel } from './SafetyPanel'
import { SoundPanel } from './SoundPanel'
import './settings.css'

export default function SettingsPage() {
  return (
    <Screen title="Settings" testId="screen-settings">
      <div className="settings">
        <div className="settings-column">
          <AccountPanel />
          <SafetyPanel />
          <SoundPanel />
          <footer className="settings-about">
            <p>Hollowtide began in 2023 as a personal project built in two weeks. Every creature, place, song and sound in it is original.</p>
            <p>The game is free. Nothing in it can be bought.</p>
            <p>Designed and created by William</p>
          </footer>
        </div>
        <div className="settings-column">
          <MovementPanel />
          <Panel as="section" className="settings-keys">
            <SectionTitle icon={uiIcon('keys')}>Keys</SectionTitle>
            <KeyList />
          </Panel>
        </div>
      </div>
    </Screen>
  )
}
