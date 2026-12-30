import { Icon } from '../../../../ui/Icon'
import './opens.css'

// The framed piece of news: nothing like it was there before
export const Opens = ({ icon, name, text }: { icon: string; name: string; text: string }) => (
  <section className="roost-opens" aria-label={`New: ${name}`} data-testid="opens">
    <span className="roost-opens-flag" aria-hidden>New</span>
    <Icon src={icon} size={48} />
    <div>
      <h5>{name}</h5>
      <p>{text}.</p>
    </div>
  </section>
)
