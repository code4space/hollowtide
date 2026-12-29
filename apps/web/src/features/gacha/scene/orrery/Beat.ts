// The eye cannot follow more than half the pace of a page
const PACE = 1 / 31
const LATER = 1.25

// Says when a picture that is painted dot by dot is due again
export class Beat {
  private last = 0
  private isNew = true

  isDue(time: number, pace = PACE): boolean {
    const since = time - this.last
    return this.isNew || since <= 0 || since >= pace
  }
  // Two that take turns never fall on the same frame
  take(time: number, isCrowded = false): boolean {
    const isDue = this.isDue(time, isCrowded ? PACE * LATER : PACE)
    if (!isDue) return false
    this.last = time
    this.isNew = false
    return true
  }
  renew() { this.isNew = true }
}
