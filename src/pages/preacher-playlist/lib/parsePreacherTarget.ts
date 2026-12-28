import { validate as uuidValidate } from 'uuid'
import { type PreacherPressTarget } from 'shared/routing'
import { parseArtist } from '../../preacher/lib/parseArtist'

const parsePreacherId = (param: string | string[] | undefined): null | string => {
  if (typeof param !== 'string') return null

  const preacher = param.trim()
  if (!preacher || !uuidValidate(preacher)) return null

  return preacher
}

/**
 * Parses the preacher page route params: a valid `preacher` uuid wins, otherwise
 * the legacy `artist` param is used as fallback.
 * @param params - Route params of the preacher page.
 * @param params.artist - Legacy artist name fallback.
 * @param params.preacher - Preacher uuid.
 * @returns The navigation target, or `null` when neither param is valid.
 */
export const parsePreacherTarget = (params: {
  artist?: string | string[]
  preacher?: string | string[]
}): null | PreacherPressTarget => {
  const preacher = parsePreacherId(params.preacher)
  if (preacher !== null) return { preacher }

  const artist = parseArtist(params.artist)
  return artist === null ? null : { artist }
}
