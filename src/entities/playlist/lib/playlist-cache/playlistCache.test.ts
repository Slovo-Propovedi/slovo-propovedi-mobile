import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { type PlaylistData } from '../playlistDataSchema'
import { putBoundedPlaylist } from './boundedPlaylistMap'
import { cachedPlaylistsAtom } from './cachedPlaylistsAtom'
import { CACHED_PLAYLISTS } from './cacheKey'
import { readCachedPlaylist } from './readCachedPlaylist'

const makePlaylist = (id: string, title: string): PlaylistData => ({
  artwork: null,
  description: '',
  id,
  sermons: [{ artist: 'Пастор', artwork: null, id: `${id}-sermon`, title: 'Проповедь' }],
  title,
})

const PLAYLIST_A = makePlaylist('a', 'Плейлист A')
const PLAYLIST_B = makePlaylist('b', 'Плейлист B')
const PLAYLIST_C = makePlaylist('c', 'Плейлист C')

describe('playlist per-id cache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('reads a stored snapshot from a cold atom', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_PLAYLISTS, JSON.stringify({ a: PLAYLIST_A }))
    cachedPlaylistsAtom(ctx, {})

    await expect(readCachedPlaylist(ctx, 'a')).resolves.toEqual(PLAYLIST_A)
  })

  test('treats corrupt JSON as an empty cache', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_PLAYLISTS, '{not-json')
    cachedPlaylistsAtom(ctx, {})

    await expect(readCachedPlaylist(ctx, 'a')).resolves.toBeUndefined()
  })

  test('rejects entries that fail the playlist schema', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_PLAYLISTS, JSON.stringify({ a: { id: 'a' } }))
    cachedPlaylistsAtom(ctx, {})

    await expect(readCachedPlaylist(ctx, 'a')).resolves.toBeUndefined()
  })

  test('reads a legacy cached playlist without aggregates', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_PLAYLISTS, JSON.stringify({ a: PLAYLIST_A }))
    cachedPlaylistsAtom(ctx, {})

    const stored = await readCachedPlaylist(ctx, 'a')

    expect(stored).toEqual(PLAYLIST_A)
    expect(stored?.durationSeconds).toBeUndefined()
    expect(stored?.preachers).toBeUndefined()
  })

  test('evicts the oldest entries beyond the bound', () => {
    let bounded = putBoundedPlaylist({}, PLAYLIST_A, 2)
    bounded = putBoundedPlaylist(bounded, PLAYLIST_B, 2)
    bounded = putBoundedPlaylist(bounded, PLAYLIST_C, 2)

    expect(Object.keys(bounded)).toEqual(['b', 'c'])
  })

  test('treats a re-stored playlist as the newest entry', () => {
    let bounded = putBoundedPlaylist({}, PLAYLIST_A, 2)
    bounded = putBoundedPlaylist(bounded, PLAYLIST_B, 2)
    bounded = putBoundedPlaylist(bounded, PLAYLIST_A, 2)

    expect(Object.keys(bounded)).toEqual(['b', 'a'])
  })
})
