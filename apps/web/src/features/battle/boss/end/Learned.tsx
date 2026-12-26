import { uiIcon } from '../../../../lib/art'
import { Icon } from '../../../../ui/Icon'

export const Learned = ({ lines }: { lines: string[] }) => (
  <section className="pixel panel deep-learned" aria-label="What you learned" data-testid="deep-learned">
    <h2><Icon src={uiIcon('scroll')} /> What you learned</h2>
    <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
  </section>
)
