import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import {
  buildSermonIndex,
  cachedPlaylistsAtom,
  forgetPlaylistHandoff,
  type PlaylistData,
  playlistHandoffAtom,
  writeCachedPlaylist,
} from 'entities/playlist'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { usePlaylistById } from './usePlaylistById'

const CUSTOM_PLAYLIST_ID = 'custom-abcdef012345'

const mockResolvePlaylistFromCache = jest.fn()
const mockResolvePlaylistFromApi = jest.fn()

// eslint-disable-next-line sonarjs/no-duplicate-string -- module id is unavoidable here
jest.mock('entities/playlist', () => {
  const actual = jest.requireActual('entities/playlist')
  return {
    ...actual,
    buildSermonIndex: jest.fn(actual.buildSermonIndex),
    forgetPlaylistHandoff: jest.fn(actual.forgetPlaylistHandoff),
    writeCachedPlaylist: jest.fn(actual.writeCachedPlaylist),
  }
})

const mockedBuildSermonIndex = jest.mocked(buildSermonIndex)
const mockedForgetPlaylistHandoff = jest.mocked(forgetPlaylistHandoff)
const mockedWriteCachedPlaylist = jest.mocked(writeCachedPlaylist)

jest.mock('shared/ui/theme/ThemeContext/ThemeProvider', () => ({
  ThemeProvider: ({ children }: { children: ReactNode }) => children,
}))

jest.mock('entities/section', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return { dynamicSectionsAtom: atom([], 'testDynamicSectionsAtom') }
})

const { FAVORITES_PLAYLIST, myPlaylistsAtom, myPlaylistsLoadedAtom } = jest.requireActual(
  'entities/playlist',
) as {
  FAVORITES_PLAYLIST: { id: string; title: string }
  myPlaylistsAtom: (ctx: unknown, value: unknown) => void
  myPlaylistsLoadedAtom: (ctx: unknown, value: boolean) => void
}

// The resolver suppresses notFound until `myPlaylistsAtom` is hydrated, so every
// test that expects a final resolution must mark the atom as loaded.
const createLoadedCtx = () => {
  const ctx = createCtx()
  myPlaylistsLoadedAtom(ctx, true)
  return ctx
}

jest.mock('./resolvePlaylistFromCache', () => ({
  resolvePlaylistFromCache: (...args: unknown[]) => mockResolvePlaylistFromCache(...args),
}))

jest.mock('./resolvePlaylistFromApi', () => ({
  resolvePlaylistFromApi: (...args: unknown[]) => mockResolvePlaylistFromApi(...args),
}))

const PLAYLIST_1: PlaylistData = {
  artwork: null,
  description: '',
  id: 'pl-1',
  sermons: [],
  title: 'Плейлист 1',
}

const PLAYLIST_2: PlaylistData = {
  artwork: null,
  description: '',
  id: 'pl-2',
  sermons: [],
  title: 'Плейлист 2',
}

// Distinct object with the same id as PLAYLIST_1 — lets tests tell which tier won
const PLAYLIST_1_SECTIONS: PlaylistData = {
  ...PLAYLIST_1,
  title: 'From sections',
}

const makeSection = (playlists: PlaylistData[]): SectionData => ({
  id: 'section-1',
  itemsSize: 'small',
  playlists,
  title: 'Раздел',
  transform: 'short',
})

describe('usePlaylistById', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('kicks the network request off before the legacy sections lookup', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(PLAYLIST_1)

    await renderHookWithProviders(() => usePlaylistById('pl-1'), { ctx: createLoadedCtx() })
    await act(async () => {})

    expect(mockResolvePlaylistFromCache).toHaveBeenCalledTimes(1)
    expect(mockResolvePlaylistFromApi).toHaveBeenCalledTimes(1)
    expect(mockResolvePlaylistFromApi.mock.invocationCallOrder[0]).toBeLessThan(
      mockResolvePlaylistFromCache.mock.invocationCallOrder[0],
    )
  })

  test('starts the network request without waiting for the per-id cache read', async () => {
    let resolveLegacy!: (playlist?: PlaylistData) => void
    mockResolvePlaylistFromCache.mockReturnValue(
      new Promise<PlaylistData | undefined>(resolve => {
        resolveLegacy = resolve
      }),
    )
    mockResolvePlaylistFromApi.mockReturnValue(new Promise(() => {}))

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), {
      ctx: createLoadedCtx(),
    })
    await act(async () => {})

    expect(mockResolvePlaylistFromApi).toHaveBeenCalledTimes(1)
    expect(mockResolvePlaylistFromApi).toHaveBeenCalledWith(PLAYLIST_1.id)
    expect(result.current.isLoading).toBe(true)

    await act(async () => {
      resolveLegacy(PLAYLIST_1)
    })

    expect(result.current.playlist).toBe(PLAYLIST_1)
    expect(result.current.isLoading).toBe(false)
  })

  test('returns the playlist resolved from the network tier', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(PLAYLIST_1)

    const { result } = await renderHookWithProviders(() => usePlaylistById('pl-1'), {
      ctx: createLoadedCtx(),
    })
    await act(async () => {})

    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(result.current.playlist).toBe(PLAYLIST_1)
  })

  test('shows notFound after the network tier fails instead of loading forever', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(undefined)

    const { result } = await renderHookWithProviders(() => usePlaylistById('pl-1'), {
      ctx: createLoadedCtx(),
    })
    await act(async () => {})

    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(true)
    expect(result.current.playlist).toBeUndefined()
  })

  test('does not call cache or network when the sections atom has the playlist', async () => {
    const ctx = createLoadedCtx()
    dynamicSectionsAtom(ctx, [makeSection([PLAYLIST_1])])

    const { result } = await renderHookWithProviders(() => usePlaylistById('pl-1'), { ctx })

    expect(result.current.playlist).toBe(PLAYLIST_1)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()
    expect(mockResolvePlaylistFromApi).not.toHaveBeenCalled()
  })

  test('renders the legacy sections cache when the per-id cache misses', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(PLAYLIST_1)

    const { result } = await renderHookWithProviders(() => usePlaylistById('pl-1'), {
      ctx: createLoadedCtx(),
    })
    await act(async () => {})

    expect(result.current.playlist).toBe(PLAYLIST_1)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(mockResolvePlaylistFromApi).toHaveBeenCalledTimes(1)
  })

  test('resets the resolved state when the playlist id changes', async () => {
    let resolveSecondId!: (playlist?: PlaylistData) => void
    mockResolvePlaylistFromCache.mockResolvedValueOnce(PLAYLIST_1).mockReturnValueOnce(
      new Promise<PlaylistData | undefined>(resolve => {
        resolveSecondId = resolve
      }),
    )

    const { rerender, result } = await renderHookWithProviders(
      ({ id }: { id: string }) => usePlaylistById(id),
      { ctx: createLoadedCtx(), initialProps: { id: 'pl-1' } },
    )
    await act(async () => {})
    expect(result.current.playlist).toBe(PLAYLIST_1)

    await act(async () => {
      rerender({ id: 'pl-2' })
    })

    expect(result.current.playlist).toBeUndefined()
    expect(result.current.isLoading).toBe(true)
    expect(result.current.notFound).toBe(false)

    await act(async () => {
      resolveSecondId(PLAYLIST_2)
    })

    expect(result.current.playlist).toBe(PLAYLIST_2)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
  })

  test('surfaces a late sections hit over an already resolved cache tier', async () => {
    const ctx = createLoadedCtx()
    mockResolvePlaylistFromCache.mockResolvedValue(PLAYLIST_1)

    const { result } = await renderHookWithProviders(() => usePlaylistById('pl-1'), { ctx })
    await act(async () => {})
    expect(result.current.playlist).toBe(PLAYLIST_1)

    await act(async () => {
      dynamicSectionsAtom(ctx, [makeSection([PLAYLIST_1_SECTIONS])])
    })

    expect(result.current.playlist).toBe(PLAYLIST_1_SECTIONS)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(mockResolvePlaylistFromApi).toHaveBeenCalledTimes(1)
  })

  test('surfaces a late sections hit over an already resolved api tier without refetching', async () => {
    const ctx = createLoadedCtx()
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(PLAYLIST_1)

    const { result } = await renderHookWithProviders(() => usePlaylistById('pl-1'), { ctx })
    await act(async () => {})
    expect(result.current.playlist).toBe(PLAYLIST_1)

    await act(async () => {
      dynamicSectionsAtom(ctx, [makeSection([PLAYLIST_1_SECTIONS])])
    })

    expect(result.current.playlist).toBe(PLAYLIST_1_SECTIONS)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(mockResolvePlaylistFromApi).toHaveBeenCalledTimes(1)
    expect(mockResolvePlaylistFromCache).toHaveBeenCalledTimes(1)
  })

  test('resolves favorites from local playlist sermons without touching cache or network', async () => {
    const ctx = createLoadedCtx()
    myPlaylistsAtom(ctx, [
      {
        id: FAVORITES_PLAYLIST.id,
        sermonIds: ['s1'],
        sermons: [
          { artist: 'P', artwork: null, audioUrl: 'https://cdn/s1.mp3', id: 's1', title: 'S1' },
        ],
        title: FAVORITES_PLAYLIST.title,
      },
    ])

    const { result } = await renderHookWithProviders(() => usePlaylistById(FAVORITES_PLAYLIST.id), {
      ctx,
    })

    expect(result.current.playlist?.title).toBe(FAVORITES_PLAYLIST.title)
    expect(result.current.playlist?.sermons).toHaveLength(1)
    expect(result.current.playlist?.sermons[0].id).toBe('s1')
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()
    expect(mockResolvePlaylistFromApi).not.toHaveBeenCalled()
  })

  test('falls back to the empty favorites stub when local playlist has no sermons', async () => {
    const ctx = createLoadedCtx()
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
    ])

    const { result } = await renderHookWithProviders(() => usePlaylistById(FAVORITES_PLAYLIST.id), {
      ctx,
    })

    expect(result.current.playlist?.sermons).toEqual([])
    expect(result.current.playlist?.title).toBe(FAVORITES_PLAYLIST.title)
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()
  })

  test('resolves a non-favorites local playlist without touching cache or network', async () => {
    const ctx = createLoadedCtx()
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
      { id: 'local-1', sermonIds: [], sermons: [], title: 'Локальный' },
    ])

    const { result } = await renderHookWithProviders(() => usePlaylistById('local-1'), { ctx })

    expect(result.current.playlist?.title).toBe('Локальный')
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()
    expect(mockResolvePlaylistFromApi).not.toHaveBeenCalled()
  })

  test('resolves local playlist sermon ids against section sermons', async () => {
    const ctx = createLoadedCtx()
    const sermon = {
      artist: 'Pastor',
      artwork: null,
      audioUrl: 'https://cdn/s1.mp3',
      id: 's1',
      title: 'S1',
    }
    const section: SectionData = {
      id: 'sec',
      itemsSize: 'small',
      playlists: [{ artwork: null, id: 'pl-x', sermons: [sermon], title: 'P' }],
      transform: 'short',
    }
    dynamicSectionsAtom(ctx, [section])
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
      { id: 'local-1', sermonIds: ['s1'], sermons: [], title: 'Локальный' },
    ])

    const { result } = await renderHookWithProviders(() => usePlaylistById('local-1'), { ctx })

    expect(result.current.playlist?.sermons).toHaveLength(1)
    expect(result.current.playlist?.sermons[0].id).toBe('s1')
  })

  test('skips local playlist sermon ids that are not available locally', async () => {
    const ctx = createLoadedCtx()
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
      { id: 'local-1', sermonIds: ['ghost'], sermons: [], title: 'Локальный' },
    ])

    const { result } = await renderHookWithProviders(() => usePlaylistById('local-1'), { ctx })

    expect(result.current.playlist?.sermons).toEqual([])
    expect(result.current.notFound).toBe(false)
  })

  test('suppresses notFound for a custom id until my playlists are hydrated', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(undefined)

    const { result } = await renderHookWithProviders(() => usePlaylistById(CUSTOM_PLAYLIST_ID))
    await act(async () => {})

    expect(result.current.playlist).toBeUndefined()
    expect(result.current.isLoading).toBe(true)
    expect(result.current.notFound).toBe(false)
  })

  test('resolves a hydrated custom playlist from tier 0 preserving its id', async () => {
    const ctx = createLoadedCtx()
    myPlaylistsAtom(ctx, [
      { id: FAVORITES_PLAYLIST.id, sermonIds: [], sermons: [], title: FAVORITES_PLAYLIST.title },
      { id: CUSTOM_PLAYLIST_ID, sermonIds: ['s1'], sermons: [], title: 'Импортированный' },
    ])

    const { result } = await renderHookWithProviders(() => usePlaylistById(CUSTOM_PLAYLIST_ID), {
      ctx,
    })

    expect(result.current.playlist?.id).toBe(CUSTOM_PLAYLIST_ID)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()
  })

  test('shows notFound for an unknown UUID once my playlists are hydrated and the API misses', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(undefined)

    const { result } = await renderHookWithProviders(
      () => usePlaylistById('11111111-2222-4333-8444-555555555555'),
      { ctx: createLoadedCtx() },
    )
    await act(async () => {})

    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(true)
    expect(result.current.playlist).toBeUndefined()
  })

  test('renders the navigation handoff on the first frame without resolving again', async () => {
    const ctx = createLoadedCtx()
    const handoff = { ...PLAYLIST_1, title: 'From handoff' }
    playlistHandoffAtom(ctx, { [PLAYLIST_1.id]: handoff })

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })

    expect(result.current.playlist).toBe(handoff)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.notFound).toBe(false)

    await act(async () => {})
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()
    expect(mockResolvePlaylistFromApi).not.toHaveBeenCalled()
  })

  test('prefers the handoff over the sections tier', async () => {
    const ctx = createLoadedCtx()
    const handoff = { ...PLAYLIST_1, title: 'From handoff' }
    playlistHandoffAtom(ctx, { [PLAYLIST_1.id]: handoff })
    dynamicSectionsAtom(ctx, [makeSection([PLAYLIST_1_SECTIONS])])

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })

    expect(result.current.playlist).toBe(handoff)
  })

  test('forgets the handoff entry when the resolution confirms notFound', async () => {
    const ctx = createLoadedCtx()
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(undefined)

    const { result, unmount } = await renderHookWithProviders(
      () => usePlaylistById(PLAYLIST_1.id),
      {
        ctx,
      },
    )
    await act(async () => {})

    expect(result.current.notFound).toBe(true)
    expect(mockedForgetPlaylistHandoff).toHaveBeenCalledWith(ctx, PLAYLIST_1.id)

    await unmount()

    // The subsequent open has no handoff short-circuit and takes the normal chain.
    mockResolvePlaylistFromApi.mockResolvedValue(PLAYLIST_1)
    const reopened = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})

    expect(reopened.result.current.playlist).toBe(PLAYLIST_1)
    expect(mockResolvePlaylistFromCache).toHaveBeenCalledTimes(2)
  })

  test('does not re-resolve after the playlist is already resolved', async () => {
    const ctx = createLoadedCtx()
    mockResolvePlaylistFromCache.mockResolvedValue(PLAYLIST_1)

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})
    expect(result.current.playlist).toBe(PLAYLIST_1)
    expect(mockResolvePlaylistFromCache).toHaveBeenCalledTimes(1)

    // Simulate a tab-return effect wave: the sections dependency flips twice.
    await act(async () => {
      dynamicSectionsAtom(ctx, [makeSection([PLAYLIST_1_SECTIONS])])
    })
    await act(async () => {
      dynamicSectionsAtom(ctx, [])
    })

    expect(mockResolvePlaylistFromCache).toHaveBeenCalledTimes(1)
    expect(mockResolvePlaylistFromApi).toHaveBeenCalledTimes(1)
    expect(result.current.playlist).toBe(PLAYLIST_1)
  })

  test('does not build the sermon index for a server playlist', async () => {
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(PLAYLIST_1)

    await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), {
      ctx: createLoadedCtx(),
    })
    await act(async () => {})

    expect(mockedBuildSermonIndex).not.toHaveBeenCalled()
  })

  test('paints a warm per-id cache snapshot on the first render with isLoading false', async () => {
    const ctx = createLoadedCtx()
    const cached = { ...PLAYLIST_1, title: 'Warm cached snapshot' }
    await writeCachedPlaylist(ctx, cached)
    mockedWriteCachedPlaylist.mockClear()
    mockResolvePlaylistFromApi.mockReturnValue(new Promise(() => {}))

    let firstRender: ReturnType<typeof usePlaylistById> | undefined
    const { result } = await renderHookWithProviders(
      () => {
        const value = usePlaylistById(PLAYLIST_1.id)
        firstRender ??= value
        return value
      },
      { ctx },
    )
    await act(async () => {})

    expect(firstRender?.playlist).toBe(cached)
    expect(firstRender?.isLoading).toBe(false)
    expect(result.current.playlist).toBe(cached)
    expect(result.current.isLoading).toBe(false)
  })

  test('paints the per-id cache when the warm map is populated after mount', async () => {
    const ctx = createLoadedCtx()
    const cached = { ...PLAYLIST_1, title: 'Warmed later' }
    mockResolvePlaylistFromCache.mockReturnValue(new Promise(() => {}))
    mockResolvePlaylistFromApi.mockReturnValue(new Promise(() => {}))

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})
    expect(result.current.playlist).toBeUndefined()
    expect(result.current.isLoading).toBe(true)

    await act(async () => {
      cachedPlaylistsAtom(ctx, { [PLAYLIST_1.id]: cached })
    })

    expect(result.current.playlist).toBe(cached)
    expect(result.current.isLoading).toBe(false)
  })

  test('persists a handed-over playlist into the per-id cache', async () => {
    const ctx = createLoadedCtx()
    const handoff = { ...PLAYLIST_1, title: 'Persisted handoff' }
    playlistHandoffAtom(ctx, { [PLAYLIST_1.id]: handoff })

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})

    expect(result.current.playlist).toBe(handoff)
    expect(mockedWriteCachedPlaylist).toHaveBeenCalledWith(ctx, handoff)
  })

  test('does not persist a local playlist handoff into the per-id cache', async () => {
    const ctx = createLoadedCtx()
    const local = { ...PLAYLIST_1, title: 'Local handoff' }
    myPlaylistsAtom(ctx, [{ id: local.id, sermonIds: [], sermons: [], title: local.title }])
    playlistHandoffAtom(ctx, { [local.id]: local })

    await renderHookWithProviders(() => usePlaylistById(local.id), { ctx })
    await act(async () => {})

    expect(mockedWriteCachedPlaylist).not.toHaveBeenCalled()
  })

  test('opens from the per-id cache and revalidates in the background', async () => {
    const ctx = createLoadedCtx()
    const cached = { ...PLAYLIST_1, title: 'Cached snapshot' }
    await writeCachedPlaylist(ctx, cached)
    mockedWriteCachedPlaylist.mockClear()
    let resolveApi!: (playlist?: PlaylistData) => void
    mockResolvePlaylistFromApi.mockReturnValue(
      new Promise<PlaylistData | undefined>(resolve => {
        resolveApi = resolve
      }),
    )

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})

    expect(result.current.playlist).toBe(cached)
    expect(mockResolvePlaylistFromCache).not.toHaveBeenCalled()

    await act(async () => {
      resolveApi(PLAYLIST_2)
    })

    expect(result.current.playlist).toBe(PLAYLIST_2)
    expect(mockedWriteCachedPlaylist).toHaveBeenCalledWith(ctx, PLAYLIST_2)
  })

  test('keeps the per-id cache when the background revalidation fails', async () => {
    const ctx = createLoadedCtx()
    const cached = { ...PLAYLIST_1, title: 'Cached snapshot' }
    await writeCachedPlaylist(ctx, cached)
    mockResolvePlaylistFromApi.mockResolvedValue(undefined)

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})

    expect(result.current.playlist).toBe(cached)
    expect(result.current.notFound).toBe(false)
  })

  test('writes the per-id cache after a successful API resolution', async () => {
    const ctx = createLoadedCtx()
    mockResolvePlaylistFromCache.mockResolvedValue(undefined)
    mockResolvePlaylistFromApi.mockResolvedValue(PLAYLIST_1)

    await renderHookWithProviders(() => usePlaylistById(PLAYLIST_1.id), { ctx })
    await act(async () => {})

    expect(mockedWriteCachedPlaylist).toHaveBeenCalledWith(ctx, PLAYLIST_1)
  })
})
