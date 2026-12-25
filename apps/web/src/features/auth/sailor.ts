const KEY = 'hollowtide.sailed'

// Private windows may refuse, then everybody is new
export function hasSailedBefore(): boolean {
  try {
    return localStorage.getItem(KEY) === 'yes'
  } catch {
    return false
  }
}

export function rememberSailor() {
  try {
    localStorage.setItem(KEY, 'yes')
  } catch {
    // Nothing to remember it with
  }
}
