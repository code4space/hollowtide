import type { CommandId, CommandTarget } from '@hollowtide/contracts';
import type { SkillEffect } from './effects.js';

export const RESOLVE = { start: 2, most: 5, perRound: 1, perFallen: 1 };
export const COMMAND_SLOTS = 4;

export interface CommandDef {
  id: CommandId; name: string; description: string; cost: number;
  // Rounds until it can be given again
  rest: number; once?: true; target: CommandTarget; effects: SkillEffect[];
  // Island whose Warden teaches it
  taughtBy?: string;
}

const COMMAND_LIST: CommandDef[] = [
  {
    id: 'press', name: 'Press the Attack', cost: 2, rest: 3, target: 'team', description: 'The whole team hits 25% harder, for one turn each',
    effects: [{ kind: 'condition', id: 'pressed', turns: 1, to: 'team' }],
  },
  {
    id: 'brace', name: 'Hold the Line', cost: 2, rest: 3, target: 'team', description: 'The whole team takes 35% less damage until this Familiar acts again',
    effects: [{ kind: 'condition', id: 'braced', turns: 0, to: 'team' }],
  },
  {
    id: 'mend', name: 'Catch Your Breath', cost: 2, rest: 3, target: 'ally', description: 'A teammate restores 25% HP and is cured',
    effects: [{ kind: 'cure', to: 'target' }, { kind: 'heal', share: 0.25, to: 'target' }],
  },
  {
    id: 'gap', name: 'Find the Gap', cost: 2, rest: 2, target: 'self', description: 'The next hit of this Familiar counts as a weakness hit, whatever its element',
    effects: [{ kind: 'ready', seeks: true }],
  },
  {
    id: 'toll', name: 'Sound the Bell', cost: 2, rest: 3, target: 'enemy', description: 'A startled foe loses 1 Guard and moves to the end of the round', taughtBy: 'drybell',
    effects: [{ kind: 'chip', guard: 1 }, { kind: 'delay' }],
  },
  {
    id: 'notYet', name: 'Not Yet', cost: 4, rest: 0, once: true, target: 'fallen', description: 'A fallen teammate stands up again with 30% HP. Once per battle', taughtBy: 'lanternmire',
    effects: [{ kind: 'revive', share: 0.3, otherwise: [] }],
  },
  {
    id: 'allHands', name: 'All Hands', cost: 3, rest: 4, target: 'enemy', description: 'Everyone who can still act strikes one foe for 55%, at once', taughtBy: 'kiln',
    effects: [{ kind: 'muster', power: 0.55 }],
  },
  {
    id: 'comeAbout', name: 'Come About', cost: 2, rest: 3, target: 'team', description: 'Teammates still to act go right after this one, and all cooldowns of the team drop by 1', taughtBy: 'vane',
    effects: [{ kind: 'hurry', to: 'team' }, { kind: 'refresh', turns: 1, to: 'team' }],
  },
  {
    id: 'turnTide', name: 'Turn the Tide', cost: 3, rest: 4, target: 'team', description: 'Gain 35 Momentum. The other side loses 20', taughtBy: 'stillwater',
    effects: [{ kind: 'momentum', amount: 35 }, { kind: 'sap', amount: 20 }],
  },
];
export const COMMANDS = Object.fromEntries(COMMAND_LIST.map((command) => [command.id, command])) as Record<CommandId, CommandDef>;
export const COMMAND_IDS = COMMAND_LIST.map(({ id }) => id);
// Rivals on High Stakes have a captain of their own
export const RIVAL_COMMANDS: CommandId[] = ['press', 'brace', 'mend'];
export const commandTaughtBy = (islandId: string) => COMMAND_LIST.find(({ taughtBy }) => taughtBy === islandId);
export const FIRST_COMMANDS = COMMAND_LIST.filter(({ taughtBy }) => !taughtBy).map(({ id }) => id);
