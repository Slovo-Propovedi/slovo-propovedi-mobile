import { useEffect, useMemo, useState } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { preachersApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'
import { type PreacherPressTarget } from 'shared/routing'
import { usePreacherSermons } from '../../preacher/lib/usePreacherSermons'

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
 * A `preacher` uuid resolves through `GET /preachers/{id}`; a legacy `artist`
 * resolves through the exact-name match of `GET /preachers?search=`.
 * @param target - Parsed route target, or `null` when the params are invalid.
 * @returns First-page loading flag, next-page loading flag, pagination state and
 *   the virtual playlist (the first page renders immediately, later pages merge
 *   as they are requested).
 */
export const usePreacherPlaylistSource = (target: null | PreacherPressTarget) => {
  const preacherParam = target !== null && 'preacher' in target ? target.preacher.trim() : ''
  const artistParam = target !== null && 'artist' in target ? target.artist.trim() : ''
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

  const {
    hasMore,
    isLoading: isSermonsLoading,
    isLoadingMore,
    items,
    loadMore,
  } = usePreacherSermons(resolvedName ?? '')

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
