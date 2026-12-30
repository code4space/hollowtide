import { ago, exactly } from './when'

export const Moment = ({ at, none = 'Never', exact = false }: { at: string | null; none?: string; exact?: boolean }) =>
  (at ? <time dateTime={at} title={exactly(at)}>{exact ? exactly(at) : ago(at)}</time> : <span className="muted">{none}</span>)
