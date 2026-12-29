import type { Song } from '../engine/notation.ts'
import type { ScoreName } from '../names.ts'
import { axolullaby } from './axolullaby.ts'
import { battle } from './battle.ts'
import { cove } from './cove.ts'
import { drybell } from './drybell.ts'
import { finale } from './finale.ts'
import { fugurnace } from './fugurnace.ts'
import { harbor } from './harbor.ts'
import { harrowhull } from './harrowhull.ts'
import { horologgerhead } from './horologgerhead.ts'
import { kiln } from './kiln.ts'
import { lanternmire } from './lanternmire.ts'
import { orrery } from './orrery.ts'
import { rival } from './rival.ts'
import { stair } from './stair.ts'
import { stillwater } from './stillwater.ts'
import { tempesteel } from './tempesteel.ts'
import { title } from './title.ts'
import { tower } from './tower.ts'
import { undertow } from './undertow.ts'
import { vane } from './vane.ts'
import { warden } from './warden.ts'

export const songs: Record<ScoreName, Song> = {
  title, harbor, cove, drybell, lanternmire, kiln, vane, stillwater, battle, rival, warden, finale, tower,
  undertow,
  harrowhull,
  axolullaby,
  tempesteel,
  fugurnace,
  horologgerhead,
  stair,
  orrery,
}
