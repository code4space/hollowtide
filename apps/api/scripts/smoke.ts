import { randomUUID } from 'node:crypto';
import type { AuthResponse, BattleAction, BattleStep, BattleView, GachaState, StarterResponse, ThrowResult } from '@hollowtide/contracts';

const BASE = process.env.API_URL ?? 'http://localhost:3101';
const FIGHTS = 8;
let token = '';

async function call<T>(method: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, {
    method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    headers: { 'content-type': 'application/json', 'x-requested-with': 'game', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${JSON.stringify(payload)}`);
  return payload as T;
}
async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${BASE}/health`).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Server did not start');
}
function choose(battle: BattleView): BattleAction {
  const me = battle.units.find((unit) => unit.id === battle.activeUnit)!;
  const inReach = new Set(battle.forecast.filter(({ action }) => action === 'attack').map(({ target: id }) => id));
  const foes = battle.units.filter((unit) => unit.side === 1 && unit.hp > 0 && (!inReach.size || inReach.has(unit.id)));
  const target = foes.find((unit) => unit.effects.taunting) ?? foes.reduce((low, unit) => (unit.hp < low.hp ? unit : low));
  if (battle.momentum[0] >= 100) return { type: 'finisher', target: target.id };
  const strike = me.skills.find((skill) => skill.target === 'enemy' && battle.forecast.some(({ action, target: id }) => action === skill.id && id === target.id));
  return strike ? { type: 'skill', skillId: strike.id, target: target.id } : { type: 'attack', target: target.id };
}

await waitForServer();
const username = `smoke_${randomUUID().slice(0, 8)}`;
token = (await call<AuthResponse>('POST', '/auth/register', { username, password: 'smoke-test-1' })).accessToken;
const { options } = await call<StarterResponse>('GET', '/starter');
const starter = await call<{ id: string }>('POST', '/starter', { speciesId: options.find((o) => o.role === 'Combat')!.id });

const team = [starter.id];
let gacha = await call<GachaState>('POST', '/gacha/draw', { currentEncounterId: null });
while (team.length < 3 && gacha.encounter) {
  const charm = (['shell', 'reed', 'pearl', 'moon'] as const).find((c) => gacha.balances[c] > 0);
  if (!charm) break;
  const result = await call<ThrowResult>('POST', '/gacha/throw', { encounterId: gacha.encounter.id, charm });
  gacha = result.state;
  if (!result.caught) continue;
  if (!result.duplicate) team.push(result.creature!.id);
  gacha = await call<GachaState>('POST', '/gacha/draw', { currentEncounterId: null });
}
const tally = { won: 0, lost: 0, rounds: 0 };
for (let i = 0; i < FIGHTS; i++) {
  let step = await call<BattleStep>('POST', '/battles', { mode: 'normal', creatureIds: team });
  while (step.battle.winner === null) step = await call<BattleStep>('POST', `/battles/${step.battle.id}/actions`, { version: step.battle.version, action: choose(step.battle) });
  tally[step.battle.winner === 0 ? 'won' : 'lost'] += 1;
  tally.rounds += step.battle.round;
}
const player = await call<AuthResponse['player']>('GET', '/player');
console.log({ team: team.length, ...tally, averageRounds: tally.rounds / FIGHTS, trainerLevel: player.trainerLevel, balances: player.balances });
