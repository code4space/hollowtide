import type { LiveEvent } from '@hollowtide/contracts';

export interface Line { send(event: LiveEvent): void; end(): void }
type Watcher = (playerId: string, present: boolean) => void;
type Timer = ReturnType<typeof setTimeout>;

const LINES_PER_PLAYER = 4;

// Who is connected right now, in this process only
export class Hub {
  private readonly lines = new Map<string, Line[]>();
  private readonly leaving = new Map<string, Timer>();
  private readonly watchers: Watcher[] = [];

  // A reload within the blip goes unnoticed
  constructor(private readonly blip = 3000) {}

  watch(watcher: Watcher) { this.watchers.push(watcher); }
  // Without those who may still come back from a reload
  present(): string[] { return [...this.lines.keys()]; }
  hangUp(playerId: string) { for (const line of [...(this.lines.get(playerId) ?? [])]) line.end(); }
  isPresent(playerId: string) { return this.lines.has(playerId) || this.leaving.has(playerId); }
  send(playerId: string, event: LiveEvent) { for (const line of this.lines.get(playerId) ?? []) line.send(event); }

  connect(playerId: string, line: Line): () => void {
    const wasPresent = this.isPresent(playerId);
    clearTimeout(this.leaving.get(playerId));
    this.leaving.delete(playerId);
    const open = [...(this.lines.get(playerId) ?? []), line];
    this.lines.set(playerId, open.slice(-LINES_PER_PLAYER));
    for (const old of open.slice(0, -LINES_PER_PLAYER)) {
      old.send({ t: 'replaced' });
      old.end();
    }
    if (!wasPresent) this.tell(playerId, true);
    return () => this.disconnect(playerId, line);
  }

  private disconnect(playerId: string, line: Line) {
    const open = this.lines.get(playerId);
    if (!open?.includes(line)) return;
    if (open.length > 1) return void this.lines.set(playerId, open.filter((other) => other !== line));
    this.lines.delete(playerId);
    this.leaving.set(playerId, setTimeout(() => {
      this.leaving.delete(playerId);
      this.tell(playerId, false);
    }, this.blip));
  }

  private tell(playerId: string, present: boolean) { for (const watcher of this.watchers) watcher(playerId, present); }

  close() {
    for (const timer of this.leaving.values()) clearTimeout(timer);
    const open = [...this.lines.values()].flat();
    this.lines.clear();
    this.leaving.clear();
    for (const line of open) line.end();
  }
}
