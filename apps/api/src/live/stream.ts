import type { RequestHandler } from 'express';
import type { LiveEvent } from '@hollowtide/contracts';
import { playerIdOf, tokenEndsAt } from '../http/middleware.js';
import type { Hub } from './hub.js';

const HEARTBEAT_MS = 10_000;
const BACKLOG_LIMIT = 1024 * 1024;

// Server-sent events, read with fetch so the token stays in a header
export const liveStream = (hub: Hub): RequestHandler => (request, response) => {
  response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' });
  const write = (text: string) => {
    // A stuck reader would fill the memory
    if (response.writableLength > BACKLOG_LIMIT) response.destroy();
    else if (!response.writableEnded) response.write(text);
  };
  const line = { send: (event: LiveEvent) => write(`data: ${JSON.stringify(event)}\n\n`), end: () => void response.end() };
  const hangUp = hub.connect(playerIdOf(request), line);
  const heartbeat = setInterval(() => write(':\n\n'), HEARTBEAT_MS);
  const expiry = setTimeout(line.end, Math.max(0, tokenEndsAt(request) - Date.now()));
  response.on('close', () => {
    clearInterval(heartbeat);
    clearTimeout(expiry);
    hangUp();
  });
  line.send({ t: 'ready' });
};
