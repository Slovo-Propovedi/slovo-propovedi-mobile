import { useAtom, useCtx } from '@reatom/npm-react'
import { useEffect, useMemo, useState } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { findPreacherHandoff, preacherHandoffAtom } from 'entities/preacher'
import { reportError } from 'shared/model/error-dialog'
import { type PreacherPressTarget } from 'shared/routing'
import { usePreacherSermons } from '../../preacher/lib/usePreacherSermons'
import { usePreacherSermonsById } from '../../preacher/lib/usePreacherSermonsById'
import { resolvePreacherIdentity } from './resolvePreacherIdentity'
import {
  parsePreacherTargetParams,
  type ResolvedTarget,
  selectResolvedIdentity,
} from './resolvePreacherTargetState'

const VIRTUAL_PLAYLIST_ID_PREFIX = 'preacher:'
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповедника'

/**
 * Builds the virtual playlist of a preacher: the resolved full name becomes the
 * title, the cover stays empty so the branded fallback artwork paints the hero,
 * and the next sermon page loads on demand when the list end is reached.
 * The identity comes from the navigation handoff first (the caller already
 * knew `{ id, name, avatar }`), then for a uuid from `GET /preachers/{id}`, and
 * for a legacy artist from the identity cache or the exact-name match of
 * `GET /preachers?search=`. A handoff hit skips the lookup request entirely;
 * the handoff-less path is unchanged.
 * @param target - Parsed route target, or `null` when the params are invalid.
 * @returns First-page loading flag, next-page loading flag, pagination state and
 *   the virtual playlist (the first page renders immediately, later pages merge
 *   as they are requested).
 */
export const usePreacherPlaylistSource = (target: null | PreacherPressTarget) => {
  const ctx = useCtx()
  const [handoffs] = useAtom(preacherHandoffAtom)
  const { artistParam, isPreacherTarget, preacherParam, targetKey } =
    parsePreacherTargetParams(target)
  const handoffIdentity = target === null ? undefined : findPreacherHandoff(handoffs, target)

  const [resolved, setResolved] = useState<null | ResolvedTarget>(null)
  const { identity: resolvedIdentity, isResolved } = selectResolvedIdentity(
    targetKey,
    handoffIdentity,
    resolved,
  )
  const resolvedName = resolvedIdentity?.name ?? null
  const isResolving = targetKey !== '' && !isResolved

  useEffect(() => {
    if (!targetKey || handoffIdentity !== undefined) return
    let isActive = true

    const load = async () => {
      try {
        const identity = await resolvePreacherIdentity(ctx, {
          artist: artistParam,
          preacher: preacherParam,
        })
        if (isActive) setResolved({ identity, key: targetKey })
      } catch (error) {
        if (!isActive) return
        reportError(error, LOAD_ERROR_MESSAGE)
        setResolved({ identity: null, key: targetKey })
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [artistParam, ctx, handoffIdentity, preacherParam, targetKey])

  // The uuid target pages its sermons only after the identity resolved, so a
  // missing preacher never fires a second failing request; the artist fallback
  // keeps the search-based source.
  const artistSermons = usePreacherSermons(isPreacherTarget ? '' : (resolvedName ?? ''))
  const preacherSermons = usePreacherSermonsById(
    isPreacherTarget && resolvedName ? preacherParam : '',
  )
  const {
    hasMore,
    isLoading: isSermonsLoading,
    isLoadingMore,
    items,
    loadMore,
  } = isPreacherTarget ? preacherSermons : artistSermons

  const playlist = useMemo<PlaylistData | undefined>(
    () =>
      resolvedName
        ? {
            artwork: null,
            id: `${VIRTUAL_PLAYLIST_ID_PREFIX}${resolvedName}`,
            sermons: items,
            title: resolvedName,
          }
        : undefined,
    [items, resolvedName],
  )

  return {
    hasMore,
    isLoading: isResolving || isSermonsLoading,
    isLoadingMore,
    loadMore,
    playlist,
  }
}
