import type { Frame } from './frame'

export interface Landing { unit: string; at: number }

const isBlow = ({ hurt, blow, popup }: Frame) => Boolean(hurt && blow && !popup?.aside)
const struckIn = (frame: Frame) => (isBlow(frame) ? frame.hurt : frame.popup?.tone === 'miss' ? frame.popup.unit : undefined)
// A picture hangs while the stage does
const secondsOf = ({ duration, stop = 0 }: Frame) => Math.max(0, duration - stop) / 1000

function landingsAfter(frames: Frame[], start: number): Landing[] {
  const { action, duration } = frames[start]!
  const landings: Landing[] = []
  let at = duration / 1000
  for (const frame of frames.slice(start + 1)) {
    if (!action || frame.show || frame.action?.unit !== action.unit || frame.action.skillId !== action.skillId) break
    const unit = struckIn(frame)
    if (unit) landings.push({ unit, at })
    at += secondsOf(frame)
  }
  return landings
}

// Tells the picture of a skill whom it strikes, and when
export const withLandings = (frames: Frame[]): Frame[] => frames.map((frame, index) =>
  frame.show?.phase === 'sketch' && frame.action ? { ...frame, show: { ...frame.show, blows: landingsAfter(frames, index) } } : frame)
