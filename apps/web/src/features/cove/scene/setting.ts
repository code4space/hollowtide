import { LAYOUTS, type Layout } from '../../hub/scene/layouts'
import { HEARTH, LAMPS } from '../coveMap'

// The harbour's light and its creatures ask for a layout. Only these parts are read.
export const SETTING: Layout = { ...LAYOUTS.wide, lamps: LAMPS, fire: HEARTH, places: [], props: [], beyond: [], flat: [] }
