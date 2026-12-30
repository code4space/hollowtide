import type { ReactNode } from 'react'
import { SectionTitle } from '../../../ui/SectionTitle'

export const Section = ({ title, icon, aside, children, testId, wide = false }: { title: string; icon?: string; aside?: ReactNode; children: ReactNode; testId?: string; wide?: boolean }) => (
  <section className="pixel panel adm-section" data-wide={wide || undefined} data-testid={testId}>
    <SectionTitle icon={icon} aside={aside}>{title}</SectionTitle>
    {children}
  </section>
)
