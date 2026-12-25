import type { StatusKind } from '@hollowtide/contracts';
import { causes, line, role, setsOff, statusOf, type Wanted } from '../src/content/crews.js';
import { REACTIONS } from '../src/content/reactions.js';

export interface Archetype { name: string; slots: (Wanted | null)[] }
const around = (status: StatusKind): Archetype[] => [
  { name: `${REACTIONS[status].name}: setter and trigger`, slots: [(species) => statusOf(species) === status, setsOff(status), null] },
  { name: `${REACTIONS[status].name}: anyone who causes it`, slots: [causes(status), setsOff(status), null] },
];
// Trios a player would build on an idea
export const ARCHETYPES: Archetype[] = [
  ...(Object.keys(REACTIONS) as StatusKind[]).flatMap(around),
  { name: 'Poison garden', slots: [line('sporrow', 'nudibrat'), line('nudibastion', 'briarmour', 'bogre'), line('tonicat', 'mopewing')] },
  { name: 'Burning kiln', slots: [line('cinderkid', 'blazehart'), line('kilnadillo'), line('kettlewren')] },
  { name: 'Wall and sharpshooter', slots: [line('cairnlet', 'briarmour', 'bellowhale'), line('stoatiletto', 'borealynx', 'hopfuse'), line('kettlewren', 'filabee', 'halcyora')] },
  { name: 'The pack', slots: [line('hollowulf'), line('borealynx', 'nudibrat'), line('lampinch')] },
  { name: 'Asleep at dusk', slots: [line('lullamoth'), line('mopewing', 'lurelet'), line('lampinch', 'prismite')] },
  { name: 'Under a Thunderhead', slots: [line('kitelet'), line('hopfuse', 'coilossus', 'bellowhale'), line('auroray', 'filabee')] },
  { name: 'Spring Tide', slots: [line('cumulamb', 'dewmote'), line('strandelope', 'buccanotter', 'stoatiletto'), line('brinepup', 'yaklet', 'bellowhale')] },
  { name: 'First and last', slots: [line('kettlewren', 'halcyora'), line('strandelope'), line('kitelet', 'hopfuse', 'yaklet', 'bogre')] },
  { name: 'One held breath', slots: [line('parasquall'), line('kitelet', 'cumulamb', 'nyaminyut'), null] },
  { name: 'Fire put out twice', slots: [line('snuffox'), line('cinderkid', 'kilnadillo', 'blazehart'), line('kettlewren', 'trumpetal')] },
  { name: 'Nothing gets through', slots: [line('glasshush', 'floeling'), line('threadle', 'cupidkodok'), line('tboy', 'tumbleslate')] },
  { name: 'Two on a string', slots: [line('cupidkodok'), line('thimbloom', 'briarmour', 'bellowhale'), role('Combat')] },
  { name: 'The band marches', slots: [line('trumpetal'), line('fizzard', 'tumbleslate', 'shortfuse'), line('bellowhale', 'cairnlet')] },
  { name: 'Shield and glass', slots: [line('brinepup'), line('shortfuse', 'cinderkid', 'stoatiletto'), line('auroray', 'erminkle', 'amethowl')] },
];
