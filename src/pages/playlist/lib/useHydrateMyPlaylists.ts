import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect } from 'react'
import { loadMyPlaylists, myPlaylistsLoadedAtom } from 'entities/playlist'

/**
 * Hydrates `myPlaylistsAtom` once, guarded by the loaded flag.
 *
 * A custom local playlist exists only in that atom, so reloading / cold-starting
 * `?playlist=custom-…` must read storage before the resolver gives up. On a tab
 * return the atom is already hydrated, so no storage read is issued; pull-to-refresh
 * and the import hook call `loadMyPlaylists` directly and still force a reload.
 */
export const useHydrateMyPlaylists = () => {
  const loadPlaylists = useAction(loadMyPlaylists)
  const [isLoaded] = useAtom(myPlaylistsLoadedAtom)

  useEffect(() => {
    if (!isLoaded) void loadPlaylists()
  }, [isLoaded, loadPlaylists])
}
