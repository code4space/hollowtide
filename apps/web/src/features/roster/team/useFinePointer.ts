import { useMediaQuery } from '../../../lib/useMediaQuery'

// Dragging is an extra for a mouse, never the only way
export const useFinePointer = () => useMediaQuery('(hover: hover) and (pointer: fine)')
