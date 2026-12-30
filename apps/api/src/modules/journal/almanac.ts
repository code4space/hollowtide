import { and, desc, eq, isNull } from 'drizzle-orm';
import type { AlmanacBranch, AlmanacEntry, AlmanacPage, AlmanacView, Element, KnowledgeLevel, MilestoneResult } from '@hollowtide/contracts';
import { ALMANAC_MILESTONES } from '../../content/almanac.js';
import { rankOf, SOULBOUND } from '../../content/affinity.js';
import { PEOPLE } from '../../content/cast.js';
import { companionOf } from '../../content/companions.js';
import { pathInto } from '../../content/evolutions.js';
import { loreOf } from '../../content/lore.js';
import { masteryView } from '../../content/mastery.js';
import { foundLine, homesOf, placeNamed, placesOf } from '../../content/places.js';
import { explain } from '../../content/facts.js';
import { PASSIVES, skillsFor } from '../../content/skills.js';
import { ultimateView } from '../../engine/view.js';
import { familyOf, findSpecies, isGreatBeast, SLEEPER_BEASTS, SPECIES, speciesView, WARDEN_BEASTS, youngest, type Species } from '../../content/species.js';
import { traitOf } from '../../content/traits.js';
import { withPlayer, type Db, type Tx } from '../../db/client.js';
import { creatures, goalClaims } from '../../db/schema.js';
import { grantReward } from '../../economy/ledger.js';
import { conflict, notFound, rejected } from '../../http/errors.js';
import { loadMarks, type Marks } from '../roster/mastery.js';
import { knowledgeView } from './knowledge.js';
import { inPeriod, loadSnapshot, type Snapshot } from './snapshot.js';

const BOOK = [...SPECIES, ...WARDEN_BEASTS, ...SLEEPER_BEASTS];
const chapterOf = ({ source }: Species, element: Element): AlmanacEntry['chapter'] => (source === 'warden' || source === 'sleeper' ? source : element);
const SIGHTED = 1, BEFRIENDED = 2, TRUSTED = 3, KINDRED = 4;
const SECRETS_OPEN_AT: KnowledgeLevel[] = [TRUSTED, KINDRED];

function stateOf(species: Species, { standingWith }: Snapshot): AlmanacEntry['state'] {
  const { met, befriended } = standingWith(species);
  return befriended ? 'befriended' : met ? 'met' : 'unknown';
}

function entryOf(species: Species, snapshot: Snapshot): AlmanacEntry {
  const { id: family, elements } = youngest(species);
  const knowledge = snapshot.facts.knowledge(species);
  const { epithet, rumour } = loreOf(species);
  return {
    id: species.id, chapter: chapterOf(species, elements[0]!), family, state: stateOf(species, snapshot), knowledge, rumour, source: species.source,
    species: knowledge >= SIGHTED ? speciesView(species) : null, epithet: knowledge >= SIGHTED ? epithet : null, places: knowledge >= SIGHTED ? homesOf(species) : [],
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

type Shown = Omit<AlmanacPage, 'entry' | 'mastery' | 'family' | 'creatureId' | 'knowledge' | 'previous' | 'following'>;
function bondPageOf(species: Species, closest: number): AlmanacPage['bondPage'] {
  if (isGreatBeast(species)) return null;
  const { page: { hint, text } } = companionOf(species);
  return { hint, text: rankOf(closest) >= SOULBOUND ? text : null };
}

function foundAt(species: Species): AlmanacPage['found'] {
  if (isGreatBeast(species)) return null;
  const places = species.source === 'branch' ? [] : placesOf(species).map((id) => ({ id, name: placeNamed(id).name }));
  return { places, text: foundLine(species) };
}
const masteryOf = (species: Species, marks: Marks) => { const { id } = youngest(species); return isGreatBeast(species) ? null : masteryView(id, marks(id)); };

// What is still closed is never sent
function pageText(species: Species, level: KnowledgeLevel, closest: number): Shown {
  const lore = loreOf(species);
  const from = <T>(needed: KnowledgeLevel, value: T) => (level >= needed ? value : null);
  return {
    found: from(SIGHTED, foundAt(species)), size: from(SIGHTED, lore.size), diet: from(SIGHTED, lore.diet), habitat: from(SIGHTED, lore.habitat), passive: from(SIGHTED, PASSIVES[species.role]),
    origin: from(BEFRIENDED, lore.origin), nature: from(BEFRIENDED, lore.nature), growth: from(BEFRIENDED, lore.growth),
    note: from(BEFRIENDED, { name: PEOPLE[lore.note.by], portrait: lore.note.by, text: lore.note.text }), trait: from(BEFRIENDED, traitOf(species)),
    skills: from(BEFRIENDED, skillsFor(species).map(({ slot, name, description, element, target, anyone, cooldown, effects }) => ({ slot, name, description, element, target, anyone, cooldown, facts: explain(effects) }))),
    ultimate: from(BEFRIENDED, ultimateView({ ...species, skills: [] })),
    gift: from(TRUSTED, lore.gift), bondPage: from(SIGHTED, bondPageOf(species, closest)),
    secrets: level < SIGHTED ? [] : lore.secrets.map(({ hint, text }, i) => ({ hint, text: from(SECRETS_OPEN_AT[i]!, text), opensAt: SECRETS_OPEN_AT[i]! })),
  };
}

export async function almanacPage(db: Db, playerId: string, speciesId: number): Promise<AlmanacPage> {
  const species = findSpecies(speciesId);
  if (!species) throw notFound('The Almanac has no such page');
  const snapshot = await loadSnapshot(db, playerId);
  const entry = entryOf(species, snapshot);
  const [own] = await db.select({ id: creatures.id, affinity: creatures.affinity }).from(creatures)
    .where(and(eq(creatures.playerId, playerId), eq(creatures.speciesId, speciesId), isNull(creatures.exiledAt))).orderBy(desc(creatures.affinity), desc(creatures.level)).limit(1);
  const at = BOOK.indexOf(species);
  return {
    entry, ...pageText(species, entry.knowledge, own?.affinity ?? 0), mastery: masteryOf(species, await loadMarks(db, playerId)), family: isGreatBeast(species) ? [] : branchesOf(species, snapshot), creatureId: own?.id ?? null,
    knowledge: knowledgeView(species, snapshot.standingWith(species), entry.knowledge), previous: BOOK[at - 1]?.id ?? null, following: BOOK[at + 1]?.id ?? null,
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
