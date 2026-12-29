import type { LineupsView, LineupView, StrategyId } from '@hollowtide/contracts';
import { ELEMENTS } from '../../../content/elements.js';
import type { Foes } from '../scout.js';
import { listed } from '../team.js';
import type { Chosen } from './choose.js';
import { capital } from './deeds.js';
import { covers, fears, type Candidate } from './shape.js';
import { nameOf } from './together.js';

export interface Asked { foes: Foes; level?: number }

const PER_LEVEL = 0.05;
// A usual team against its equals comes out even
const STEEPNESS = 3.7;
const levelsAbove = (team: Candidate[], level?: number) => (level ? team.reduce((sum, { reading }) => sum + reading.setup.level, 0) / team.length - level : 0);
const oddsOf = ({ shape: { team, might } }: Chosen, { level }: Asked) => might + levelsAbove(team, level) * PER_LEVEL;
const shareOf = (odds: number) => Math.round(100 / (1 + Math.exp(-odds * STEEPNESS)));

const VERDICTS: [from: number, text: string][] = [[75, 'This should go well.'], [58, 'Good odds, if you play it with care.'], [42, 'It could go either way.'], [25, 'This will be hard.'], [0, 'Better not, for now.']];
const BIG_GAP = 4;
const TOLD = 2;
function reasonsOf(team: Candidate[], { foes, level }: Asked): string[] {
  const coming = ELEMENTS.filter((element) => foes.some((foe) => foe.includes(element)));
  const hard = team.filter((member) => foes.some((foe) => foe.some((element) => covers(member, element))));
  const harm = coming.map((element) => ({ element, names: team.filter((member) => fears(member, element)).map(nameOf) })).filter(({ names }) => names.length > 0).sort((a, b) => b.names.length - a.names.length);
  const above = Math.round(levelsAbove(team, level));
  return [
    ...(above <= -BIG_GAP ? [`They are about ${-above} levels ahead of you.`] : above >= BIG_GAP ? [`You are about ${above} levels ahead of them.`] : []),
    hard.length ? `${listed(hard.map(nameOf))} ${hard.length === 1 ? 'finds' : 'find'} a weak spot here${harm.length ? '' : ', and nobody has much to fear'}.` : 'Nobody finds a weak spot here.',
    ...harm.slice(0, TOLD).map(({ element, names }) => `${capital(element)} hurts ${listed(names)}.`),
  ];
}
export function againstOf(chosen: Chosen, asked: Asked): LineupView['against'] {
  if (!asked.foes.length) return null;
  const score = shareOf(oddsOf(chosen, asked));
  return { score, text: [VERDICTS.find(([from]) => score >= from)![1], ...reasonsOf(chosen.shape.team, asked)].join(' ') };
}

const BEST = 2;
const LONE_FOE = 0.15;
// Never the first choice then
const MANY_FOES = -2;
const FOR_ONE: StrategyId = 'slayer';
// Only one kind means one big thing
function fitting(chosen: Chosen, asked: Asked): number {
  const { foes } = asked;
  return oddsOf(chosen, asked) + (chosen.strategy.id !== FOR_ONE || !foes.length ? 0 : foes.length === 1 ? LONE_FOE : MANY_FOES);
}
export function picksOf(all: Chosen[], asked: Asked, views: LineupView[]): LineupsView['picks'] {
  const [able, viewOf] = [all.filter(({ isLacking }) => !isLacking), (id: StrategyId) => views.find(({ strategy }) => strategy === id)!];
  const ranked = (able.length ? able : all).sort((a, b) => fitting(b, asked) - fitting(a, asked));
  const fits = ranked.slice(0, BEST).map(({ strategy, shape }) => {
    const reason = asked.foes.length ? reasonsOf(shape.team, { foes: asked.foes })[0]! : viewOf(strategy.id).strengths[0];
    return { strategy: strategy.id, why: [strategy.pitch.fits, reason].filter(Boolean).join(' ') };
  });
  // The one that is most itself, whatever they bring
  const [bold] = ranked.slice(BEST).sort((a, b) => peakOf(viewOf(b.strategy.id)) - peakOf(viewOf(a.strategy.id)));
  return [...fits, ...(bold ? [{ strategy: bold.strategy.id, why: bold.strategy.pitch.bold }] : [])];
}
const peakOf = ({ axes }: LineupView) => { const values = Object.values(axes).sort((a, b) => b - a); return values[0]! - values[values.length >> 1]!; };
