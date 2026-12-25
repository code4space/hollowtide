import { personOf } from '../../../lib/art'

// A scrap somebody left between the pages
export const Note = ({ name, portrait, text }: { name: string; portrait: string; text: string }) => (
  <figure className="note" data-testid="almanac-note">
    <img src={personOf(portrait)} alt="" width={96} height={96} />
    <blockquote>{text}</blockquote>
    <figcaption>{name}</figcaption>
  </figure>
)
