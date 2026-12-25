import type { Logger } from 'pino';
import type { DuelClock } from '../content/duels.js';
import type { Db } from '../db/client.js';
import { DuelRoom } from '../modules/duel/room.js';
import { friendIds } from '../modules/friends/service.js';
import { Hub } from './hub.js';

export interface Live { hub: Hub; room: DuelRoom; close(): void }

export function createLive({ db, logger, clock, blip }: { db: Db; logger: Logger; clock?: DuelClock; blip?: number }): Live {
  const hub = new Hub(blip);
  const tellFriends = (playerId: string) => {
    friendIds(db, playerId).then((ids) => { for (const id of ids) hub.send(id, { t: 'changed', what: 'friends' }); })
      .catch((err) => logger.error({ err }, 'Friends could not be told'));
  };
  const room = new DuelRoom({ db, hub, logger, clock, onSeats: (ids) => ids.forEach(tellFriends) });
  hub.watch(tellFriends);
  return { hub, room, close: () => { room.close(); hub.close(); } };
}
