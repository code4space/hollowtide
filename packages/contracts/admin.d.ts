// What the harbour office and the server say to each other. Players never load this
import type { AccountStatus, Balances, Depth, Element, Feature, PlaceId, Resource, Role, SleeperId, Tier } from './index.js';

export type AdminRole = 'owner' | 'manager' | 'support';
export type Permission =
  | 'players.read' | 'players.recover' | 'players.moderate' | 'players.grant' | 'players.unlock' | 'players.reset'
  | 'audit.read' | 'staff.manage';
export type AdminAction =
  | 'resources' | 'experience' | 'familiar.give' | 'familiar.edit' | 'familiar.remove' | 'familiar.return' | 'unlock'
  | 'status' | 'recovery' | 'signout' | 'reset' | 'restore'
  | 'admin.signin' | 'admin.refused' | 'admin.setup' | 'admin.password' | 'staff.add' | 'staff.edit' | 'staff.code';

export interface AdminSelf { id: string; name: string; role: AdminRole; permissions: Permission[]; endsAt: string }
export interface AdminLoginBody { name: string; password: string }
export interface AdminSetupBody { code: string; password: string }
export interface AdminPasswordBody { current: string; password: string }

export interface AuditChange { what: string; before: string | number | null; after: string | number | null }
export interface AuditEntry {
  id: number; at: string; admin: string; player: { id: string; name: string } | null;
  action: AdminAction; summary: string; changes: AuditChange[]; reason: string; address: string | null;
}
export interface Paged<T> { rows: T[]; total: number; page: number; pageCount: number }
export interface AuditQuery { page: number; player?: string; admin?: string; action?: AdminAction; from?: string; to?: string }

export interface OverviewView {
  players: number; online: number; today: number; week: number; joinedWeek: number; blocked: number; openRecoveries: number;
  joined: { day: string; count: number }[];
  newest: PlayerLine[];
  recent: AuditEntry[];
}

export type PlayerSort = 'seen' | 'joined' | 'level' | 'name' | 'familiars';
export interface PlayersQuery { page: number; search?: string; status?: AccountStatus | 'online'; sort: PlayerSort; way: 'up' | 'down' }
export interface PlayerLine {
  id: string; username: string; status: AccountStatus; online: boolean; level: number; familiars: number;
  dust: number; shards: number; island: string | null; createdAt: string; lastSeenAt: string | null;
}

export interface FamiliarLine {
  id: string; speciesId: number; name: string; sprite: string; tier: Tier; role: Role; elements: Element[];
  level: number; exp: number; star: number; ranks: { role: number; element: number; signature: number };
  affinity: number; bond: string; power: number; temperament: string; grown: boolean; caughtAt: string; removedAt: string | null; inTeam: boolean;
  // Why it cannot be taken away right now
  busy: string | null;
}
export interface FamiliarsQuery { page: number; search?: string; removed?: boolean; sort: 'power' | 'level' | 'newest' | 'name' | 'tier' }
export interface LedgerLine { id: number; at: string; resource: Resource; delta: number; source: string }

export interface PlayerSheet extends Omit<PlayerLine, 'dust' | 'shards' | 'island' | 'familiars'> {
  statusUntil: string | null; statusNote: string | null; lastLoginAt: string | null; sessions: number;
  exp: number; expToNext: number; balances: Balances; familiars: number; kinds: number;
  team: FamiliarLine[]; lineups: { slot: number; name: string; team: { id: string; name: string | null }[] }[];
  record: { wins: number; losses: number }; duels: { rating: number; won: number; lost: number };
  title: string | null; place: PlaceId; millLevel: number; towerBest: number;
  guide: { step: number; of: number; title: string | null };
  islands: { id: string; name: string; cleared: number; of: number; finished: boolean; camps: { id: string; name: string; reached: boolean }[] }[];
  sleepers: { id: SleeperId; name: string; depth: number; wins: number; tries: number }[];
  features: { id: Feature; name: string; open: boolean; granted: boolean; opensWith: string }[];
  recovery: { left: number; of: number; saved: boolean; officeCodeUntil: string | null };
  busy: { battle: string | null; expedition: string | null; spire: number | null; duel: boolean; shifts: number };
}

export interface CatalogueSpecies { id: number; name: string; sprite: string; tier: Tier; role: Role; elements: Element[]; family: number; stage: { at: number; of: number }; from: 'wild' | 'branch' | 'mission' }
export interface Catalogue {
  species: CatalogueSpecies[];
  resources: { id: Resource; name: string; group: 'searches' | 'currency' | 'keepsakes' | 'food' | 'gifts' | 'books' }[];
  limits: { star: number; levelsPerStar: number; rank: number; affinity: number; level: number; millLevel: number; guide: number; spire: number; amount: number };
  bonds: { name: string; at: number }[];
  roles: { id: AdminRole; name: string; permissions: Permission[] }[];
}

// Each change names itself once, so a repeated one does nothing
export interface Deed { requestId: string; reason: string }
// The player's name, typed by hand
export interface ConfirmedDeed extends Deed { confirm: string }

export interface ResourcesBody extends Deed { changes: Partial<Balances> }
export interface ExperienceBody extends Deed { level: number; exp: number }
export interface FamiliarShape { level: number; star: number; ranks: { role: number; element: number; signature: number }; affinity: number }
// A duplicate follows the rules of the game, a separate one is another of its kind
export interface GiveFamiliarBody extends Deed { speciesId: number; count: number; as: 'duplicate' | 'separate'; shape?: FamiliarShape }
export interface EditFamiliarBody extends Deed, FamiliarShape { speciesId: number }
export type Unlock =
  | { kind: 'guide'; step: number }
  | { kind: 'island'; id: string; to: 'finished' | 'untouched' }
  | { kind: 'camp'; id: string; camp: string }
  | { kind: 'sleeper'; id: SleeperId; depth: 0 | Depth }
  | { kind: 'spire'; floor: number }
  | { kind: 'mill'; level: number }
  | { kind: 'feature'; id: Feature; open: boolean };
export interface UnlockBody extends Deed { unlock: Unlock }
export interface StatusBody extends ConfirmedDeed { status: AccountStatus; until: string | null; note: string }
export interface RecoveryIssued { code: string; until: string }

export interface BackupLine { id: string; at: string; admin: string; reason: string; level: number; familiars: number }

export interface StaffLine { id: string; name: string; role: AdminRole; active: boolean; ready: boolean; codeUntil: string | null; lastLoginAt: string | null; createdAt: string; self: boolean }
export interface AddStaffBody extends Deed { name: string; role: AdminRole }
export interface EditStaffBody extends Deed { role: AdminRole; active: boolean }
export interface SetupIssued { name: string; code: string; until: string }
