import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { myPlaylistsLoadedAtom } from 'entities/playlist'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useHydrateMyPlaylists } from './useHydrateMyPlaylists'

const mockLoadMyPlaylists = jest.fn()

jest.mock('entities/playlist', () => {
  const actual = jest.requireActual('entities/playlist')
  const { action } = jest.requireActual('@reatom/framework')

  return {
    ...actual,
    loadMyPlaylists: action(() => mockLoadMyPlaylists(), 'loadMyPlaylistsMock'),
  }
})

describe('useHydrateMyPlaylists', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('reads my playlists when the atom is not hydrated yet', async () => {
    const ctx = createCtx()
    myPlaylistsLoadedAtom(ctx, false)

    await renderHookWithProviders(() => useHydrateMyPlaylists(), { ctx })

    expect(mockLoadMyPlaylists).toHaveBeenCalledTimes(1)
  })

  test('skips the storage read when the atom is already hydrated', async () => {
    const ctx = createCtx()
    myPlaylistsLoadedAtom(ctx, true)

    await renderHookWithProviders(() => useHydrateMyPlaylists(), { ctx })

    expect(mockLoadMyPlaylists).not.toHaveBeenCalled()
  })

  test('does not re-read when the hydration flag flips after mount', async () => {
    const ctx = createCtx()
    myPlaylistsLoadedAtom(ctx, false)

    await renderHookWithProviders(() => useHydrateMyPlaylists(), { ctx })
    expect(mockLoadMyPlaylists).toHaveBeenCalledTimes(1)

    await act(async () => {
      myPlaylistsLoadedAtom(ctx, true)
    })

    expect(mockLoadMyPlaylists).toHaveBeenCalledTimes(1)
  })
})
