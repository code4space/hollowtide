import './shine.css'

const MOTES = 7

// Five stars: now and then the air around it glints
export const Shine = () => (
  <span className="roost-shine" aria-hidden data-testid="shine">{Array.from({ length: MOTES }, (_, index) => <i key={index} />)}</span>
)
