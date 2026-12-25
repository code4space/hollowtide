import { Panel } from '../Panel'
import { Example } from './Example'

const TIERS = [1, 2, 3, 4, 5, 6, 7, 8]
const SHEETS = ['paper', 'night', 'timber', 'brass', 'slot'] as const

export const Materials = () => (
  <div className="gallery-grid">
    {SHEETS.map((material) => (
      <Example key={material} code={`<Panel material="${material}">`}>
        <Panel material={material}>
          <h3>{material}</h3>
          <p>The tide waits for no one.</p>
        </Panel>
      </Example>
    ))}
    <Example code='<a className="pixel pixel-link panel">'>
      <a className="pixel pixel-link panel" href="#lit">
        <h3>A sheet to press</h3>
        <p>Lights up under the hand.</p>
      </a>
    </Example>
    <Example code='<h1 className="sign">'>
      <span className="sign">Harbour</span>
    </Example>
    <Example code='<span className="banner">, --cloth or data-element'>
      <span className="banner">Chapter one</span>
      <span className="banner" data-element="tide">Tide</span>
    </Example>
    <Example code='<button className="slot">, aria-pressed lights it'>
      <button type="button" className="slot gallery-slot">Rest</button>
      <button type="button" className="slot gallery-slot" aria-pressed>Chosen</button>
    </Example>
    <Example code='<div className="pixel" data-tier="5">'>
      {TIERS.map((tier) => (
        <span key={tier} className="pixel gallery-tier" data-tier={tier}>{tier}</span>
      ))}
    </Example>
    <Example code='<span className="pill">, <span className="badge-count">'>
      <span className="pill">120 <b>Dust</b></span>
      <span className="gallery-badge"><span className="badge-count">3</span></span>
    </Example>
  </div>
)
