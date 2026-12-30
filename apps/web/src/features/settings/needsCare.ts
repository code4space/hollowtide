import type { RecoveryView } from '@hollowtide/contracts'

const FEW = 2
export const needsCare = ({ left, saved }: RecoveryView) => !saved || left <= FEW
