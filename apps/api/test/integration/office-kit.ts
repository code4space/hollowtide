import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { AdminRole, AdminSelf } from '@hollowtide/contracts/admin';
import { invite } from '../../src/modules/admin/staff.js';
import type { Game } from './harness.js';

export const OFFICE_PASSWORD = 'lantern over dark water';
type Method = 'get' | 'post' | 'put' | 'delete';

export const officeCall = (app: Game['app'], cookie?: string) => (method: Method, path: string, body?: object) => {
  const call = request(app)[method](`/api/admin${path}`).set('x-requested-with', 'office');
  return (cookie ? call.set('cookie', cookie) : call).send(body);
};
export const officeCookie = (response: request.Response) => response.get('set-cookie')![0]!.split(';')[0]!;

export async function joinOffice(game: Game, role: AdminRole = 'owner') {
  const name = `${role} ${randomUUID().slice(0, 8)}`;
  const { code } = await game.db.transaction((tx) => invite(tx, name, role));
  const response = await officeCall(game.app)('post', '/setup', { code, password: OFFICE_PASSWORD });
  const cookie = officeCookie(response);
  return { ...(response.body as AdminSelf), cookie, call: officeCall(game.app, cookie) };
}
export type Officer = Awaited<ReturnType<typeof joinOffice>>;
export const deed = (more: object = {}) => ({ requestId: randomUUID(), reason: 'Because a test says so', ...more });
