import { HALL, Room, TALL } from '../room.ts'
import { gate, guard, throne } from './halls.ts'
import { bunks, chalk, charts, clocks, jars } from './quarters.ts'
import { bells, crates, lamps, nets } from './stores.ts'

const DRAWINGS: Record<string, (room: Room) => void> = { gate, guard, throne, bells, crates, nets, lamps, clocks, chalk, charts, jars, bunks }

export const ROOMS = Object.keys(DRAWINGS)

export function drawRoom(name: string, lit: boolean) {
  const room = new Room(name === 'throne' ? HALL : TALL, lit, ROOMS.indexOf(name) + 3)
  DRAWINGS[name]!(room)
  return room.finish()
}
