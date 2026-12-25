const NAMES: Record<string, string> = { Escape: 'Esc', Backspace: 'Back', ' ': 'Space' }
const SPOKEN: Record<string, string> = {
  Escape: 'Escape', Backspace: 'Backspace', ArrowUp: 'Arrow up', ArrowDown: 'Arrow down', ArrowLeft: 'Arrow left', ArrowRight: 'Arrow right', '?': 'Question mark',
}

const Face = ({ name }: { name: string }) => {
  if (name.startsWith('Arrow')) return <span className="key-arrow" data-way={name.slice(5)} />
  return NAMES[name] ?? (name.length === 1 ? name.toUpperCase() : name)
}

export const KeyCap = ({ name }: { name: string }) => (
  <kbd className="keycap" aria-label={SPOKEN[name]}>
    <Face name={name} />
  </kbd>
)

// A corner note on a button, seen by keyboard players only
export const KeyHint = ({ name }: { name: string }) => (
  <kbd className="keycap key-hint" aria-hidden>
    <Face name={name} />
  </kbd>
)
