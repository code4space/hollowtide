import { pathBetween, place, type Point } from '../../../src/features/adventure/map/geometry.ts'

// Where the server puts each place and which ways are open to see, hidden ones left out
const TABLE = {
  drybell: 'landing 8,42 tidepools wreck; tidepools 22,52 hut; wreck 23,27 hut; hut 37,41 crossing; crossing 49,30 kelp cliffs; kelp 59,49 belltower; cliffs 62,15 belltower; belltower 75,26 bellfoot; bellfoot 87,39 warden; warden 91,14',
  lanternmire: 'alder 4,30 sedge rush; sedge 17,12 osier teasel; rush 18,48 teasel; osier 32,6 hawthorn; teasel 32,34 hawthorn; hawthorn 45,17 juniper; juniper 53,36 tansy moss; tansy 62,13 bryony moss; moss 67,47 fennel; fennel 77,32 bryony yarrow; bryony 78,8 yarrow; yarrow 90,25 larch; larch 93,45',
  kiln: 'jetty 4,30 row shade; row 17,11 garden; shade 17,49 cistern; cistern 31,37 garden annealer; garden 33,11 annealer; annealer 46,24 rim; rim 54,43 shed dunes; shed 66,24 coil; dunes 65,53 sluice; sluice 78,34 coil bank; coil 80,9 bank; bank 91,23 furnace; furnace 93,43',
  vane: 'quay 4,41 lowvane gulls; lowvane 16,20 gulls kites larder; gulls 21,51 larder; kites 32,7 perch; larder 36,35 perch; perch 47,19 spindle shelf; spindle 57,5 crown; shelf 56,36 highvane letters; highvane 58,54; crown 73,9 letters; letters 76,31 loft; loft 90,20 ironbird; ironbird 92,42',
  stillwater: 'strand 4,30 fleet gallery; fleet 17,11 tally; gallery 18,49 tally; tally 33,31 terrace glass moon crest engine; terrace 32,7 bell; bell 51,14 tally; glass 53,47 moon engine; moon 37,53; crest 67,14 kettle; engine 69,39 kettle; kettle 83,26 wave; wave 93,9',
}
const SECRET = { drybell: [[78, 51]], lanternmire: [[81, 53]], kiln: [[84, 55]], vane: [[79, 53]], stillwater: [[47, 2], [84, 51]] } as const

export type IsleId = keyof typeof TABLE
export const ISLE_IDS = Object.keys(TABLE) as IsleId[]
export interface Isle { spots: (Point & { id: string })[]; secret: Point[]; trails: Point[][] }

export function isleOf(id: IsleId): Isle {
  const rows = TABLE[id].split('; ').map((row) => {
    const [name, at, ...exits] = row.split(' ')
    const [x, y] = at!.split(',').map(Number)
    return { id: name!, exits, ...place({ x: x!, y: y! }) }
  })
  const spotOf = (name: string) => rows.find((row) => row.id === name)!
  return { spots: rows, secret: SECRET[id].map(([x, y]) => place({ x, y })), trails: rows.flatMap((row) => row.exits.map((exit) => pathBetween(row, spotOf(exit)))) }
}
