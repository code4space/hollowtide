import type { AxisId, CommandId, Stance, StrategyId } from '@hollowtide/contracts';

export type JobId = 'front' | 'healer' | 'hitter' | 'opener' | 'helper' | 'grinder' | 'starter' | 'closer' | 'caller' | 'lover' | 'jailer' | 'weakener' | 'drummer' | 'soloist' | 'keeper' | 'breaker';
export type Lean = AxisId | 'links' | 'weather' | 'evenness';
export interface StrategyDef {
  id: StrategyId; name: string; idea: string;
  // Without the first one it does not work
  jobs: [JobId, JobId, JobId];
  leans: Partial<Record<Lean, number>>;
  stance: Stance; commands: { id: CommandId; why: string }[];
}

export const STRATEGIES: StrategyDef[] = [
  { id: 'balanced', name: 'Even Keel', idea: 'One of each role, few holes', jobs: ['front', 'hitter', 'healer'], leans: { evenness: 0.4 }, stance: 'balanced', commands: [] },
  { id: 'burst', name: 'First Light', idea: 'Win before round three', jobs: ['opener', 'opener', 'helper'], leans: { burst: 0.45 }, stance: 'aggressive', commands: [] },
  { id: 'sustain', name: 'Long Haul', idea: 'Never fall, never hurry', jobs: ['healer', 'front', 'grinder'], leans: { staying: 0.45 }, stance: 'defensive', commands: [] },
  { id: 'combo', name: 'Chain Work', idea: 'One leaves it, another sets it off', jobs: ['starter', 'closer', 'hitter'], leans: { links: 0.5 }, stance: 'aggressive', commands: [] },
  { id: 'weather', name: 'Own Weather', idea: 'Bring the sky you like', jobs: ['caller', 'lover', 'lover'], leans: { weather: 0.5 }, stance: 'balanced', commands: [] },
  { id: 'control', name: 'Not Your Turn', idea: 'They never get to play', jobs: ['jailer', 'weakener', 'hitter'], leans: { control: 0.45 }, stance: 'balanced', commands: [] },
  { id: 'ultimate', name: 'Full Bar', idea: 'Everything for the next ultimate', jobs: ['drummer', 'soloist', 'keeper'], leans: { momentum: 0.45 }, stance: 'balanced', commands: [] },
  { id: 'slayer', name: 'Sleeper Watch', idea: 'One big thing, read well', jobs: ['breaker', 'keeper', 'front'], leans: { staying: 0.2 }, stance: 'boss', commands: [] },
];
export const strategyOf = (id: StrategyId) => STRATEGIES.find((strategy) => strategy.id === id)!;
