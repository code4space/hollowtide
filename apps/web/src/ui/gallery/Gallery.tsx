import { SectionTitle } from '../SectionTitle'
import { Panel } from '../Panel'
import { Screen } from '../Screen'
import { Bars } from './Bars'
import { Buttons } from './Buttons'
import { Controls } from './Controls'
import { Icons } from './Icons'
import { Materials } from './Materials'
import { Messages } from './Messages'
import { Words } from './Words'
import './gallery.css'

const PARTS = [
  { title: 'Materials', Part: Materials },
  { title: 'Buttons', Part: Buttons },
  { title: 'Bars and medals', Part: Bars },
  { title: 'Controls', Part: Controls },
  { title: 'Messages', Part: Messages },
  { title: 'Type', Part: Words },
  { title: 'Icons', Part: Icons },
]

// Development only, every shared piece in one place
export default function Gallery() {
  return (
    <Screen title="Gallery" testId="screen-gallery">
      {PARTS.map(({ title, Part }) => (
        <Panel as="section" key={title}>
          <SectionTitle>{title}</SectionTitle>
          <Part />
        </Panel>
      ))}
    </Screen>
  )
}
