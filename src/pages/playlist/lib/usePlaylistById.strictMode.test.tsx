import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { StrictMode } from 'react'
import { myPlaylistsLoadedAtom } from 'entities/playlist'
import { playlistsMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { usePlaylistById } from './usePlaylistById'

const PLAYLIST_ID = '123e4567-e89b-12d3-a456-426614174000'

const mockFindOne = jest.fn()

jest.mock('shared/api', () => {
  const actual = jest.requireActual('shared/api')
  return {
    ...actual,
    playlistsApi: {
      getPlaylists: () => ({
        playlistControllerFindOne: (...args: unknown[]) => mockFindOne(...args),
      }),
    },
  }
})

jest.mock('entities/section', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return { dynamicSectionsAtom: atom([], 'testDynamicSectionsAtom') }
})

jest.mock('./resolvePlaylistFromCache', () => ({
  resolvePlaylistFromCache: async () => undefined,
}))

describe('usePlaylistById StrictMode resolution wave', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('two effects during a pending request issue exactly one GET /playlists/{id}', async () => {
    let resolveRequest!: (value: unknown) => void
    mockFindOne.mockReturnValue(
      new Promise(resolve => {
        resolveRequest = resolve
      }),
    )

    const ctx = createCtx()
    myPlaylistsLoadedAtom(ctx, true)

    const { result } = await renderHookWithProviders(() => usePlaylistById(PLAYLIST_ID), {
      AdditionalWrapper: StrictMode,
      ctx,
    })
    await act(async () => {})

    expect(mockFindOne).toHaveBeenCalledTimes(1)
    expect(mockFindOne).toHaveBeenCalledWith(PLAYLIST_ID)

    await act(async () => {
      resolveRequest(playlistsMocks.getPlaylistControllerFindOneResponseMock({ id: PLAYLIST_ID }))
    })

    expect(result.current.playlist?.id).toBe(PLAYLIST_ID)
  })
})
