import { Glade } from './Glade'
import type { Hollows } from './hollow'
import { Orrery } from './orrery/Orrery'
import { Stair } from './stair/Stair'

export const HOLLOWS: Hollows = { glade: Glade.open, stair: Stair.open, orrery: Orrery.open }
