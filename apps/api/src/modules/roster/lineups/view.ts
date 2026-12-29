import type { CommandId, LineupsView, LineupView } from '@hollowtide/contracts';
import type { Deeds } from '../evolution.js';
import type { Scouted } from '../scout.js';
import { againstOf, picksOf, type Asked } from './against.js';
import { chooseAll, gather, judgeOf, type Chosen, type Crew } from './choose.js';
import { growthsOf } from './growth.js';
import { lacksOf } from './lacks.js';
import { synergiesOf } from './together.js';
import { upgradesOf } from './upgrades.js';
import { commandsOf, countersOf, membersOf, planOf, strengthsOf, weaknessesOf } from './words.js';

export interface Question extends Asked {
  // Everybody counts for the scale, but only who is free can join
  roster: Scouted[]; free: Scouted[]; deeds: Deeds; commands: CommandId[];
  // Equal stats for all, so nobody has to grow
  isEven: boolean;
}

function viewOf(chosen: Chosen, crew: Crew, { foes, level, commands }: Question): Omit<LineupView, 'upgrades' | 'lacks'> {
  const { strategy, shape, found } = chosen;
  const axes = crew.scale.of(shape.axes);
  return {
    strategy: strategy.id, name: strategy.name, idea: strategy.idea, plan: planOf(chosen), members: membersOf(chosen, crew), synergies: synergiesOf(shape.team, found),
    strengths: strengthsOf(chosen, axes, foes), weaknesses: weaknessesOf(chosen, crew, axes, foes), counters: countersOf(chosen, crew),
    axes, commands: commandsOf(strategy, commands), against: againstOf(chosen, { foes, level }),
  };
}

export function lineupsFor(question: Question): Pick<LineupsView, 'lineups' | 'picks'> {
  const { roster, free, foes, deeds, isEven } = question;
  if (!free.length) return { lineups: [], picks: [] };
  const crew = gather(roster, foes, free);
  const judge = judgeOf(crew);
  const all = chooseAll(crew, judge);
  const growths = isEven ? null : growthsOf(free, crew, deeds);
  const away = roster.filter((each) => !free.includes(each));
  const lineups = all.map((chosen): LineupView => ({
    ...viewOf(chosen, crew, question), upgrades: upgradesOf(chosen, crew, judge, growths), lacks: lacksOf(chosen, crew, { away, growths: growths ?? [], deeds }),
  }));
  return { lineups, picks: picksOf(all, question, lineups) };
}
