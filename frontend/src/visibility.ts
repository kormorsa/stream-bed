import type { Visibility } from './api'
import type { IconName } from './icons'

/** The three visibility levels, in order of how open they are. */
export const VIS: { id: Visibility; icon: IconName; label: string; hint: string }[] = [
  { id: 'public', icon: 'globe', label: 'vis.public', hint: 'vis.publicHint' },
  { id: 'private', icon: 'hidden', label: 'vis.private', hint: 'vis.privateHint' },
  { id: 'protected', icon: 'lock', label: 'vis.protected', hint: 'vis.protectedHint' },
]
export const visOf = (id: string) => VIS.find(v => v.id === id) || VIS[0]
