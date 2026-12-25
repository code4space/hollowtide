import { whoIs, type Who } from '../../../life/who'

type Friend = Parameters<typeof whoIs>[0]

let known: ReadonlyMap<string, Who> = new Map()

// The scene is told ids only, their characters wait here
export const remember = (friends: readonly Friend[]) => { known = new Map(friends.map((friend) => [friend.id, whoIs(friend)])) }
export const soulOf = (id: string): Who => known.get(id) ?? {}
