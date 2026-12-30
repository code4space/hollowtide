import { Familiar, type FamiliarProps } from '../life/Familiar'
import { STAGED, type StagedPose } from '../life/staged'
import './sprite.css'

export type SpritePose = StagedPose

interface Props extends Omit<FamiliarProps, 'form' | 'hold'> {
  sprite: string
  view: 'front' | 'back'
  pose?: SpritePose
}

// A living creature where a screen only knows its picture
export function CreatureSprite({ sprite, pose = 'idle', className = '', ...life }: Props) {
  return <Familiar form={sprite} hold={STAGED[pose]} className={`creature-sprite ${className}`} {...life} />
}
