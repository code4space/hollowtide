const isLooking = () => !document.hidden && document.hasFocus()

// Calls the player back from another window
export function callFromTitle(words: string) {
  if (isLooking()) return
  const usual = document.title
  document.title = words
  const back = () => {
    if (!isLooking()) return
    document.title = usual
    removeEventListener('focus', back)
    document.removeEventListener('visibilitychange', back)
  }
  addEventListener('focus', back)
  document.addEventListener('visibilitychange', back)
}
