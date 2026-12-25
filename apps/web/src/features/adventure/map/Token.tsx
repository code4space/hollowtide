import type { CSSProperties } from 'react'
import type { NodeKind } from '@hollowtide/contracts'
import { drawnFile } from '../art'
import type { NodeState } from '../nodes'
import { tokenColumn } from './landmarks'

const ROWS: Record<NodeState, number> = { far: 0, open: 1, here: 1, cleared: 2, blocked: 3 }

// Small medal that names the kind of a place
export const Token = ({ kind, state, className = '' }: { kind: NodeKind; state: NodeState; className?: string }) => (
  <span className={`token ${className}`} style={{ '--column': tokenColumn(kind), '--row': ROWS[state], backgroundImage: `url(${drawnFile('tokens')})` } as CSSProperties} aria-hidden />
)
