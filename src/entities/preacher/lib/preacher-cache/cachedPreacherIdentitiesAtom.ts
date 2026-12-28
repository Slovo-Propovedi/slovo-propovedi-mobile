import { atom } from '@reatom/framework'
import { type CachedPreacherIdentities } from './cachedPreacherIdentitiesSchema'

// Warm in-memory copy of the persisted artist -> identity map.
export const cachedPreacherIdentitiesAtom = atom<CachedPreacherIdentities>(
  {},
  'cachedPreacherIdentitiesAtom',
)
