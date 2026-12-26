// What only a Sleeper does on the stage, one part of a frame
export interface BossCue {
  // Poses by unit, ahead of everything else
  poses?: Record<string, string>
  // The raised blow comes to nothing
  answered?: boolean
  moment?: 'wakes' | 'gathers' | 'turns' | 'sinks' | 'sleeps'
}
