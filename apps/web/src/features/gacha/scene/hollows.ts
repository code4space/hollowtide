import { Glade } from './Glade'
import type { Hollows } from './hollow'
import { Stair } from './stair/Stair'

// STAND-IN: the orrery is still being painted
export const HOLLOWS: Hollows = { glade: Glade.open, stair: Stair.open, orrery: Glade.open }
