import { and, desc, eq, isNull } from 'drizzle-orm';
import type { AlmanacBranch, AlmanacEntry, AlmanacPage, AlmanacView, FamiliarityLevel, MilestoneResult } from '@hollowtide/contracts';
import { ALMANAC_MILESTONES } from '../../content/almanac.js';
import { PEOPLE } from '../../content/cast.js';
import { pathInto } from '../../content/evolutions.js';
import { loreOf } from '../../content/lore.js';
import { PASSIVES, skillsFor } from '../../content/skills.js';
import { findSpecies, SPECIES, speciesView, WARDEN_BEASTS, youngest, type Species } from '../../content/species.js';
import { traitOf } from '../../content/traits.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { creatures, goalClaims } from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { familiarityView } from './familiarity.js';
import { inPeriod, loadSnapshot, type Snapshot } from './snapshot.js';

const BOOK = [...SPECIES, ...WARDEN_BEASTS];
const SIGHTED = 1, BEFRIENDED = 2, TRUSTED = 3, KINDRED = 4;
const SECRETS_OPEN_AT: FamiliarityLevel[] = [TRUSTED, KINDRED];

function stateOf(species: Species, { bondWith }: Snapshot): AlmanacEntry['state'] {
  const { met, befriended } = bondWith(species);
  return befriended ? 'befriended' : met ? 'met' : 'unknown';
}

function entryOf(species: Species, snapshot: Snapshot): AlmanacEntry {
  const { id: family, elements } = youngest(species);
  const familiarity = snapshot.facts.familiarity(species);
  const { epithet, rumour } = loreOf(species);
  return {
    id: species.id, chapter: species.warden ? 'warden' : elements[0]!, family, state: stateOf(species, snapshot), familiarity, rumour, wild: species.wild,
    species: familiarity >= SIGHTED ? speciesView(species) : null, epithet: familiarity >= SIGHTED ? epithet : null,
  };
}

const claimId = (at: number) => `almanac:${at}`;
function milestonesOf({ claimed }: Snapshot, befriended: number): AlmanacView['milestones'] {
  return ALMANAC_MILESTONES.map(({ at, reward }) =>
    ({ at, reward, state: claimed.has(inPeriod(claimId(at), '')) ? 'claimed' : befriended >= at ? 'ready' : 'active' }));
}

function viewOf(snapshot: Snapshot): AlmanacView {
  const befriended = snapshot.facts.kin.length;
  return {
    entries: BOOK.map((species) => entryOf(species, snapshot)), befriended, milestones: milestonesOf(snapshot, befriended),
    met: SPECIES.filter(({ id }) => snapshot.facts.met.has(id)).length, total: SPECIES.length,
  };
}
export const almanacView = async (db: Db | Tx, playerId: string): Promise<AlmanacView> => viewOf(await loadSnapshot(db, playerId));

const familyOf = (species: Species) => SPECIES.filter((member) => youngest(member) === youngest(species));
function branchesOf(species: Species, snapshot: Snapshot): AlmanacBranch[] {
  const seen = ({ id }: Species) => snapshot.facts.met.has(id);
  return familyOf(species).map((member) => {
    const path = pathInto(member.id);
    return {
      id: member.id, from: path?.from.id ?? null, state: stateOf(member, snapshot), current: member === species,
      species: seen(member) ? speciesView(member) : null, whisper: path && seen(path.from) ? path.whisper : null,
    };
  });
}

type Shown = Omit<AlmanacPage, 'entry' | 'family' | 'creatureId' | 'familiarity' | 'previous' | 'following'>;
// What is still closed is never sent
function pageText(species: Species, level: FamiliarityLevel): Shown {
  const lore = loreOf(species);
  const from = <T>(needed: FamiliarityLevel, value: T) => (level >= needed ? value : null);
  return {
    size: from(SIGHTED, lore.size), diet: from(SIGHTED, lore.diet), habitat: from(SIGHTED, lore.habitat), passive: from(SIGHTED, PASSIVES[species.role]),
    origin: from(BEFRIENDED, lore.origin), nature: from(BEFRIENDED, lore.nature), growth: from(BEFRIENDED, lore.growth),
    note: from(BEFRIENDED, { name: PEOPLE[lore.note.by], portrait: lore.note.by, text: lore.note.text }), trait: from(BEFRIENDED, traitOf(species)),
    skills: from(BEFRIENDED, skillsFor(species).map(({ slot, name, description, element, target, cooldown }) => ({ slot, name, description, element, target, cooldown }))),
    gift: from(TRUSTED, lore.gift),
    secrets: level < SIGHTED ? [] : lore.secrets.map(({ hint, text }, i) => ({ hint, text: from(SECRETS_OPEN_AT[i]!, text), opensAt: SECRETS_OPEN_AT[i]! })),
  };
}

export async function almanacPage(db: Db, playerId: string, speciesId: number): Promise<AlmanacPage> {
  const species = findSpecies(speciesId);
  if (!species) throw notFound('The Almanac has no such page');
  const snapshot = await loadSnapshot(db, playerId);
  const entry = entryOf(species, snapshot);
  const [own] = await db.select({ id: creatures.id }).from(creatures)
    .where(and(eq(creatures.playerId, playerId), eq(creatures.speciesId, speciesId), isNull(creatures.exiledAt))).orderBy(desc(creatures.level)).limit(1);
  const at = BOOK.indexOf(species);
  return {
    entry, ...pageText(species, entry.familiarity), family: species.warden ? [] : branchesOf(species, snapshot), creatureId: own?.id ?? null,
    familiarity: familiarityView(species, snapshot.bondWith(species), entry.familiarity), previous: BOOK[at - 1]?.id ?? null, following: BOOK[at + 1]?.id ?? null,
  };
}

export const claimMilestone = (db: Db, playerId: string, at: number): Promise<MilestoneResult> => withPlayer(db, playerId, async (tx) => {
  const snapshot = await loadSnapshot(tx, playerId);
  const milestone = viewOf(snapshot).milestones.find((step) => step.at === at);
  if (!milestone) throw notFound('The Almanac has no such seal');
  if (milestone.state === 'claimed') throw conflict('already_claimed', 'You already collected this reward');
  if (milestone.state === 'active') throw rejected('milestone_not_reached', `Befriend ${at} kinds of driftkin first`);
  await tx.insert(goalClaims).values({ playerId, goalId: claimId(at) });
  if (!(await grantReward(tx, playerId, milestone.reward, 'almanac', claimId(at)))) throw conflict('already_claimed', 'You already collected this reward');
  snapshot.claimed.add(inPeriod(claimId(at), ''));
  return { almanac: viewOf(snapshot), balances: milestone.reward };
});
