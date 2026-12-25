import { Drawn } from '../Drawn'

// Things that lie around the chart
export const Desk = () => (
  <div className="desk" aria-hidden>
    <Drawn name="scrolls" className="desk-scrolls" />
    <Drawn name="ink" className="desk-ink" />
    <span className="desk-divider">
      <Drawn name="divider" />
      <Drawn name="glint" frames={4} x={24} y={8} className="desk-glint" />
    </span>
    <Drawn name="glow" className="desk-glow" />
    <Drawn name="lamp" frames={4} className="desk-lamp" />
  </div>
)
