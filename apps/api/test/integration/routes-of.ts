import type { Express } from 'express';

interface Layer { route?: { path: string; methods: Record<string, boolean> }; handle: { stack?: Layer[] } }
type Route = [method: string, path: string];
const routesIn = (layers: Layer[]): Route[] => layers.flatMap(({ route, handle }) =>
  (route ? Object.keys(route.methods).map((method): Route => [method.toUpperCase(), route.path]) : routesIn(handle.stack ?? [])));

// The office has its own door and is mounted first
const parts = (app: Express) => {
  const layers = (app as unknown as { router: { stack: Layer[] } }).router.stack;
  const office = layers.findIndex(({ handle }) => routesIn(handle.stack ?? []).some(([, path]) => path === '/staff'));
  if (office < 0) throw new Error('The office is not mounted');
  return { office: routesIn([layers[office]!]), game: routesIn(layers.filter((_, at) => at !== office)) };
};
export const gameRoutesOf = (app: Express) => parts(app).game;
export const officeRoutesOf = (app: Express) => parts(app).office;
