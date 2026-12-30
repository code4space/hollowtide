import type { AdminRole, Permission } from '@hollowtide/contracts/admin';

const SUPPORT: Permission[] = ['players.read', 'players.recover', 'audit.read'];
const MANAGER: Permission[] = [...SUPPORT, 'players.moderate', 'players.grant', 'players.unlock'];
const OWNER: Permission[] = [...MANAGER, 'players.reset', 'staff.manage'];

export const ROLES: Record<AdminRole, { name: string; permissions: Permission[] }> = {
  owner: { name: 'Owner', permissions: OWNER },
  manager: { name: 'Manager', permissions: MANAGER },
  support: { name: 'Support', permissions: SUPPORT },
};
export const ADMIN_ROLES = Object.keys(ROLES) as AdminRole[];
export const may = (role: AdminRole, permission: Permission) => ROLES[role].permissions.includes(permission);
