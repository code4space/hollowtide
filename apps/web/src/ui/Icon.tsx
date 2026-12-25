interface Props {
  src: string
  // Whole multiples of the drawn size stay sharp
  size?: number
  label?: string
  className?: string
}

export const Icon = ({ src, size = 24, label = '', className = '' }: Props) => (
  <img src={src} alt={label} width={size} height={size} className={`icon ${className}`} draggable={false} />
)
