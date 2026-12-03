import { useAtom, useCtx } from '@reatom/npm-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildLocalPlaylist,
  buildSermonIndex,
  myPlaylistsAtom,
  myPlaylistsLoadedAtom,
  type PlaylistData,
  playlistHandoffAtom,
  readCachedPlaylist,
  writeCachedPlaylist,
} from 'entities/playlist'
import { dynamicSectionsAtom } from 'entities/section'
import { resolvePlaylistFromApi } from './resolvePlaylistFromApi'
import { resolvePlaylistFromCache } from './resolvePlaylistFromCache'

interface PlaylistResolution {
  playlist: PlaylistData | undefined
  playlistId: string
  tier: ResolvedTier
}

type ResolvedTier = 'api' | 'cache-id' | 'cache' | 'sections' | null

/**
 * Resolves a playlist id to a renderable playlist.
 *
 * Tier order: a local playlist (built synchronously from `myPlaylistsAtom`),
 * the navigation handoff (the caller already held the full playlist), the live
 * sections atom, the per-id persisted snapshot (revalidated in the background),
 * the legacy full-sections snapshot and finally the API. Handoff/sections/local
 * data render on the first frame and never trigger a refetch, matching the
 * established stale-tolerant tier semantics; only the per-id cache revalidates.
 * @param playlistId - Playlist id from the route param.
 * @returns Loading/not-found flags and the resolved playlist, if any.
 */
export const usePlaylistById = (playlistId: string) => {
  const ctx = useCtx()
  const [sections] = useAtom(dynamicSectionsAtom)
  const [localPlaylists] = useAtom(myPlaylistsAtom)
  const [myPlaylistsLoaded] = useAtom(myPlaylistsLoadedAtom)
  const [handoffPlaylists] = useAtom(playlistHandoffAtom)
  const [resolution, setResolution] = useState<PlaylistResolution>({
    playlist: undefined,
    playlistId: '',
    tier: null,
  })
  const resolvedIdRef = useRef<null | string>(null)
  const inFlightIdRef = useRef<null | string>(null)

  const localPlaylist = localPlaylists.find(playlist => playlist.id === playlistId)
  const isLocal = localPlaylist !== undefined
  // The sermon index is only needed to expand id-only local playlists: a server
  // playlist must never pay the whole-catalog index build.
  const localBuilt = useMemo(() => {
    if (!localPlaylist) return undefined
    return buildLocalPlaylist(localPlaylist, buildSermonIndex(sections, localPlaylists))
  }, [localPlaylist, localPlaylists, sections])
  const handoffPlaylist = handoffPlaylists[playlistId]
  const playlistFromSections = useMemo(
    () => sections.flatMap(section => section.playlists ?? []).find(p => p.id === playlistId),
    [sections, playlistId],
  )

  useEffect(() => {
    if (!playlistId || isLocal || handoffPlaylist || playlistFromSections) return
    // A resolved playlist (any tier) and an in-flight resolution both outlive a
    // tab-return effect wave: no repeat storage read and no repeat network call.
    if (resolvedIdRef.current === playlistId || inFlightIdRef.current === playlistId) return
    inFlightIdRef.current = playlistId

    let cancelled = false
    let settled = false
    const settle = (playlist: PlaylistData | undefined, tier: ResolvedTier) => {
      if (cancelled) return
      settled = true
      inFlightIdRef.current = null
      resolvedIdRef.current = playlistId
      setResolution({ playlist, playlistId, tier })
    }

    void (async () => {
      const cached = await readCachedPlaylist(ctx, playlistId)
      if (cached) {
        settle(cached, 'cache-id')
        const fresh = await resolvePlaylistFromApi(playlistId)
        if (!fresh || cancelled) return
        void writeCachedPlaylist(ctx, fresh)
        setResolution({ playlist: fresh, playlistId, tier: 'api' })
        return
      }

      const legacyCached = await resolvePlaylistFromCache(playlistId)
      if (cancelled) return
      if (legacyCached) {
        settle(legacyCached, 'cache')
        return
      }

      const apiPlaylist = await resolvePlaylistFromApi(playlistId)
      if (cancelled) return
      if (apiPlaylist) void writeCachedPlaylist(ctx, apiPlaylist)
      settle(apiPlaylist, 'api')
    })()

    return () => {
      cancelled = true
      if (!settled) inFlightIdRef.current = null
    }
  }, [ctx, handoffPlaylist, isLocal, playlistFromSections, playlistId])

  if (isLocal) return { isLoading: false, notFound: false, playlist: localBuilt }
  if (handoffPlaylist) return { isLoading: false, notFound: false, playlist: handoffPlaylist }

  const currentResolution = resolution.playlistId === playlistId ? resolution : null
  const playlist = playlistFromSections ?? currentResolution?.playlist
  const resolvedTier: ResolvedTier = playlistFromSections
    ? 'sections'
    : (currentResolution?.tier ?? null)
  // A custom local playlist lives only in `myPlaylistsAtom`; until that atom is
  // hydrated a lookup legitimately misses and the sections/cache/API chain cannot
  // find it either. Suppressing notFound until hydration avoids the premature
  // «Плейлист не найден» flash on reload / native cold start of `?playlist=custom-…`.
  const notFound = !playlistId || (!playlist && resolvedTier !== null)
  const isNotFound = myPlaylistsLoaded && notFound
  const isLoading = !playlist && !isNotFound

  return { isLoading, notFound: isNotFound, playlist }
}
