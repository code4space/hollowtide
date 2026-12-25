import './medal.css'

interface Props {
  value: number
  kind?: 'level' | 'star' | 'plain'
  // Spoken in place of the number
  label?: string
  size?: 'normal' | 'big'
}

const spoken = (kind: string, value: number) => (kind === 'star' ? `${value} ${value === 1 ? 'star' : 'stars'}` : `Level ${value}`)

// A struck coin for a level, a star or a rank
export const Medal = ({ value, kind = 'level', label = spoken(kind, value), size = 'normal' }: Props) => (
  <span className="medal" data-kind={kind} data-size={size} role="img" aria-label={label}>
    <span aria-hidden>{value}</span>
  </span>
)
