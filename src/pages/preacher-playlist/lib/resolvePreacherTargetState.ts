import { type PreacherItem } from 'entities/preacher'
import { type PreacherPressTarget } from 'shared/routing'

export interface ResolvedTarget {
  identity: null | PreacherItem
  key: string
}

interface PreacherTargetParams {
  artistParam: string
  isPreacherTarget: boolean
  preacherParam: string
  targetKey: string
}

const EMPTY_TARGET_PARAMS: PreacherTargetParams = {
  artistParam: '',
  isPreacherTarget: false,
  preacherParam: '',
  targetKey: '',
}

/**
 * Parses the trimmed target params and the generation key of a preacher target.
 * @param target - Parsed route target, or null when the params are invalid.
 */
export const parsePreacherTargetParams = (
  target: null | PreacherPressTarget,
): PreacherTargetParams => {
  if (target === null) return EMPTY_TARGET_PARAMS

  if ('preacher' in target) {
    const preacherParam = target.preacher.trim()
    const targetKey = preacherParam ? `preacher:${preacherParam}` : ''
    return { artistParam: '', isPreacherTarget: preacherParam !== '', preacherParam, targetKey }
  }

  const artistParam = target.artist.trim()
  const targetKey = artistParam ? `artist:${artistParam}` : ''
  return { artistParam, isPreacherTarget: false, preacherParam: '', targetKey }
}

/**
 * Resolves which identity and loading state the target currently has: the
 * navigation handoff wins, otherwise the stored resolution for the same key.
 * @param targetKey - Generation key of the current target.
 * @param handoffIdentity - Identity handed over at navigation time, if any.
 * @param resolved - Last identity resolved through the lookup chain.
 */
export const selectResolvedIdentity = (
  targetKey: string,
  handoffIdentity: PreacherItem | undefined,
  resolved: null | ResolvedTarget,
): { identity: null | PreacherItem; isResolved: boolean } => {
  if (!targetKey) return { identity: null, isResolved: false }
  if (handoffIdentity) return { identity: handoffIdentity, isResolved: true }
  if (resolved?.key !== targetKey) return { identity: null, isResolved: false }

  return { identity: resolved.identity, isResolved: true }
}
