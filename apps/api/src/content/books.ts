import type { Book } from '@hollowtide/contracts';

export const BOOKS: Record<Book, { name: string; many: string; exp: number; text: string }> = {
  notes: { name: 'Drift Notes', many: 'Drift Notes', exp: 150, text: 'A few loose pages, somewhat damp' },
  log: { name: "Ship's Log", many: "Ship's Logs", exp: 700, text: 'Weather, mostly. The rest is worth it' },
  memoir: { name: "Captain's Memoir", many: "Captain's Memoirs", exp: 3000, text: 'Everything one captain learned, and three lies' },
};
export const BOOK_IDS = Object.keys(BOOKS) as Book[];
