import { useEffect, useMemo, useState } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { preachersApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'
import { type PreacherPressTarget } from 'shared/routing'
import { usePreacherSermons } from '../../preacher/lib/usePreacherSermons'
import { usePreacherSermonsById } from '../../preacher/lib/usePreacherSermonsById'

const VIRTUAL_PLAYLIST_ID_PREFIX = 'preacher:'
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповедника'

interface ResolvedTarget {
  key: string
  name: null | string
}

const normalizeName = (name: string) => name.trim().toLowerCase()

const resolveName = async ({
  artist,
  preacher,
}: {
  artist: string
  preacher: string
}): Promise<null | string> => {
  if (preacher) {
    const entity = await preachersApi.getPreachers().preacherControllerFindOne(preacher)
    return entity.name
  }
  if (!artist) return null

  const response = await preachersApi.getPreachers().preacherControllerFindAll({ search: artist })
  const normalizedArtist = normalizeName(artist)
  return (
    response.preachers.find(
      preacherEntity => normalizeName(preacherEntity.name) === normalizedArtist,
    )?.name ?? null
  )
}

/**
 * Builds the virtual playlist of a preacher: the resolved full name becomes the
 * title, the cover stays empty so the branded fallback artwork paints the hero,
 * and the next sermon page loads on demand when the list end is reached.
 * A `preacher` uuid resolves the name through `GET /preachers/{id}` and pages
 * its sermons through `GET /preachers/{id}/sermons`; a legacy `artist` resolves
 * through the exact-name match of `GET /preachers?search=` and keeps the
 * search-based `usePreacherSermons` fallback.
 * @param target - Parsed route target, or `null` when the params are invalid.
 * @returns First-page loading flag, next-page loading flag, pagination state and
 *   the virtual playlist (the first page renders immediately, later pages merge
 *   as they are requested).
 */
export const usePreacherPlaylistSource = (target: null | PreacherPressTarget) => {
  const preacherParam = target !== null && 'preacher' in target ? target.preacher.trim() : ''
  const artistParam = target !== null && 'artist' in target ? target.artist.trim() : ''
  const isPreacherTarget = preacherParam !== ''
  const targetKey = preacherParam
    ? `preacher:${preacherParam}`
    : artistParam
      ? `artist:${artistParam}`
      : ''

  const [resolved, setResolved] = useState<null | ResolvedTarget>(null)
  const isResolved = targetKey !== '' && resolved?.key === targetKey
  const resolvedName = isResolved ? resolved.name : null
  const isResolving = targetKey !== '' && !isResolved

  useEffect(() => {
    if (!targetKey) return
    let isActive = true

    const load = async () => {
      try {
        const name = await resolveName({ artist: artistParam, preacher: preacherParam })
        if (isActive) setResolved({ key: targetKey, name })
      } catch (error) {
        if (!isActive) return
        reportError(error, LOAD_ERROR_MESSAGE)
        setResolved({ key: targetKey, name: null })
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [artistParam, preacherParam, targetKey])

  // The uuid target pages its sermons only after the name resolved, so a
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
