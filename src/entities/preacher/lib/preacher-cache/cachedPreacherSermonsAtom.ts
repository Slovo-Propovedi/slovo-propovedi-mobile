import { atom } from '@reatom/framework'
import { type CachedPreacherSermons } from './cachedPreacherSermonsSchema'

// Warm in-memory copy of the per-uuid sermon snapshots: a repeat open in the
// same session reads it without touching AsyncStorage.
export const cachedPreacherSermonsAtom = atom<CachedPreacherSermons>(
  {},
  'cachedPreacherSermonsAtom',
)
