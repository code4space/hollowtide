import type { ForecastView } from '@hollowtide/contracts'

// What a blow would do, for whoever cannot see the plate
export const outlookOf = (row: ForecastView | undefined) =>
  row ? `, ${row.damage} damage${row.effect === 'weak' ? ', weak' : row.effect === 'resist' ? ', resists' : ''}${row.breaks ? ', breaks guard' : ''}${row.fells ? ', fells' : ''}${row.holds ? ', cannot fall yet' : ''}` : ''
