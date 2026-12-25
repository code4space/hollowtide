import type { AlmanacBranch } from '@hollowtide/contracts'

export interface Twig extends AlmanacBranch {
  column: number
  row: number
  // Rows down from the parent
  drop: number
}

// Grows to the right, every further child starts a row below
export function growTree(family: readonly AlmanacBranch[]): Twig[] {
  const twigs: Twig[] = []
  let rows = 0
  const grow = (branch: AlmanacBranch, column: number, row: number, parentRow: number) => {
    twigs.push({ ...branch, column, row, drop: row - parentRow })
    family.filter(({ from }) => from === branch.id).forEach((child, i) => grow(child, column + 1, i ? ++rows : row, row))
  }
  family.filter(({ from }) => !family.some(({ id }) => id === from)).forEach((root, i) => grow(root, 0, i ? ++rows : 0, i ? rows : 0))
  return twigs
}
