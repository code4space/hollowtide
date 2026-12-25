import { uiIcon } from '../../lib/art'
import { Button, type Tone } from '../Button'
import { Example } from './Example'

const TONES: Tone[] = ['white', 'red', 'orange', 'green', 'blue', 'purple', 'yellow', 'dark']

export const Buttons = () => (
  <>
    <div className="gallery-grid">
      <Example code='<Button weight="primary">'>
        <Button weight="primary" size="big">Set sail</Button>
      </Example>
      <Example code='<Button>'>
        <Button>Change team</Button>
      </Example>
      <Example code='<Button weight="quiet">'>
        <Button weight="quiet">Not now</Button>
      </Example>
      <Example code='<Button icon={uiIcon("refresh")} hint="r">'>
        <Button tone="blue" icon={uiIcon('refresh')} hint="r">Again</Button>
      </Example>
      <Example code='<Button size="small">'>
        <Button size="small">Small</Button>
      </Example>
      <Example code='className="btn-icon" with aria-label'>
        <Button tone="dark" className="btn-icon" aria-label="Sort"><img src={uiIcon('sort')} alt="" /></Button>
        <Button tone="dark" className="btn-icon" aria-label="Sort, on" aria-pressed><img src={uiIcon('sort')} alt="" /></Button>
      </Example>
    </div>
    <div className="row">
      {TONES.map((tone) => (
        <Button key={tone} tone={tone}>{tone}</Button>
      ))}
    </div>
    <div className="row">
      {TONES.map((tone) => (
        <Button key={tone} tone={tone} disabled>{tone}</Button>
      ))}
      <Button weight="quiet" disabled>quiet</Button>
    </div>
  </>
)
