import { CODE_LENGTH } from './lobbyProps'

// One real field lies over six painted boxes
export function WordBoxes({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="word-field">
      Got a code?
      <span className="word-boxes">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase().trim())}
          maxLength={CODE_LENGTH}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          data-testid="join-code"
        />
        <span className="word-code" aria-hidden>
          {Array.from({ length: CODE_LENGTH }, (_, i) => <span key={i} data-empty={!value[i]} data-next={i === value.length}>{value[i]}</span>)}
        </span>
      </span>
    </label>
  )
}
