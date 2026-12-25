// "Marked, target, 2 turns: Takes 25% more" is a name, its reach and a note
export function partsOf(text: string) {
  const colon = text.lastIndexOf(': ')
  const named = colon > 0 && text.slice(0, colon).includes(',')
  const line = named ? text.slice(0, colon) : text
  const comma = line.indexOf(', ')
  return { head: comma < 0 ? line : line.slice(0, comma), reach: comma < 0 ? '' : line.slice(comma), note: named ? text.slice(colon) : '' }
}
