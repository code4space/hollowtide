import type { CardId } from './cards'

const NOWHERE = { left: 0, top: 0, right: 0, bottom: 0 }
type Root = HTMLElement | null

export const boxOf = (root: Root, card: CardId) => root?.querySelector(`[data-card="${card}"]`)?.getBoundingClientRect() ?? NOWHERE
const leftOf = (root: Root, unitId: string) => root?.querySelector(`[data-unit-button="${unitId}"]`)?.getBoundingClientRect().left ?? 0
// Reading order on the screen
export const inOrder = (root: Root, unitIds: string[]) => [...unitIds].sort((a, b) => leftOf(root, a) - leftOf(root, b))
