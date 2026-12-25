export interface ToastNote {
  id: number
  text: string
  icon?: string
  tone: 'good' | 'plain' | 'bad'
}

const STAY_MS = 4200
let notes: readonly ToastNote[] = []
let count = 0
const listeners = new Set<() => void>()

function change(next: readonly ToastNote[]) {
  notes = next
  listeners.forEach((listener) => listener())
}

export const dismissToast = (id: number) => change(notes.filter((note) => note.id !== id))

// Short news that needs no answer
export function toast(text: string, { icon, tone = 'plain' }: Partial<Pick<ToastNote, 'icon' | 'tone'>> = {}) {
  const id = ++count
  change([...notes.filter((note) => note.text !== text), { id, text, icon, tone }].slice(-3))
  setTimeout(() => dismissToast(id), STAY_MS)
}

export const toastStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  read: () => notes,
}
