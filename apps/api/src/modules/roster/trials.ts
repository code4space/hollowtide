import type { BattleStep, TrialBody } from '@hollowtide/contracts';
import { pathsOf } from '../../content/evolutions.js';
import { getSpecies } from '../../content/species.js';
import { trialOf } from '../../content/trials.js';
import { withPlayer, type Db } from '../../db/client.js';
import { buildReflection } from '../../engine/enemies.js';
import { rejected } from '../../http/errors.js';
import { openBattle } from '../battle/service.js';
import type { Random } from '../gacha/odds.js';
import { battleSetup } from './creature.js';
import { teamAtHome } from './service.js';
import { trialLock } from './trial-view.js';

// As often as one likes, and always by hand
export const startTrial = (db: Db, random: Random, playerId: string, id: string, { targetSpeciesId, creatureIds }: TrialBody): Promise<BattleStep> => withPlayer(db, playerId, async (tx, player) => {
  const team = await teamAtHome(tx, playerId, creatureIds);
  const row = team.find((member) => member.id === id);
  if (!row) throw rejected('candidate_needed', 'It is about the one who wants to change. It has to be there itself');
  const path = pathsOf(row.speciesId).find(({ to }) => to.id === targetSpeciesId);
  const trial = trialOf(targetSpeciesId);
  if (!path || !trial) throw rejected('no_trial', `Nothing waits in the water for ${getSpecies(row.speciesId).name}`);
  const lock = trialLock(path, row);
  if (lock) throw rejected('trial_locked', `It does not dare to look yet. ${lock}`);
  return openBattle(tx, random, player, {
    mode: 'trial', trial: { creatureId: id, target: targetSpeciesId }, vow: { id: trial.vow, creatureId: id },
    team: team.map(battleSetup), foes: buildReflection(trial), grade: 'elite',
  });
});
