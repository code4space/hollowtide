import type { ReactNode } from 'react'
import { Icon } from './Icon'

// Heading of a sheet or a part of it, with a chart line below
export const SectionTitle = ({ icon, children, aside }: { icon?: string; children: ReactNode; aside?: ReactNode }) => (
  <header className="section-title">
    {icon && <Icon src={icon} />}
    <h2>{children}</h2>
    {aside}
  </header>
)
