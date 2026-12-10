import { createCtx } from '@reatom/framework'
import { act, fireEvent } from '@testing-library/react-native'
import {
  FAVORITES_PLAYLIST,
  type LocalPlaylistData,
  myPlaylistsAtom,
  type PlaylistData,
} from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { useSermonPlayback } from './useSermonPlayback'

const mockPlayNewSermon = jest.fn()

jest.mock('entities/player', () => ({
  usePlayNewSermon: () => mockPlayNewSermon,
}))

const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'

const PLAYLIST_A: PlaylistData = {
  artwork: null,
  id: 'pl-a',
  sermons: [],
  title: 'Плейлист A',
}
const PLAYLIST_B: PlaylistData = {
  artwork: null,
  id: 'pl-b',
  sermons: [],
  title: 'Плейлист B',
}
const ORPHAN_SERMON: SermonData = {
  artist: 'Проповедник',
  artwork: null,
  audioUrl: 'https://example.com/sermon.mp3',
  id: 'sermon-1',
  title: 'Проповедь',
}
const ONE_PLAYLIST_SERMON: SermonData = { ...ORPHAN_SERMON, playlists: [PLAYLIST_A] }
const MULTI_PLAYLIST_SERMON: SermonData = {
  ...ORPHAN_SERMON,
  playlists: [PLAYLIST_A, PLAYLIST_B],
}

const renderPlayback = async () => {
  const result: { current: null | ReturnType<typeof useSermonPlayback> } = { current: null }
  const Probe = () => {
    const value = useSermonPlayback()
    result.current = value
    return value.modal
  }
  const utils = await renderWithProviders(<Probe />, { ctx: createCtx() })
  return { ...utils, result }
}

describe('useSermonPlayback', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('plays without a playlist when the sermon belongs to none', async () => {
    const { result } = await renderPlayback()

    await act(async () => {
      result.current?.onSermonPress(ORPHAN_SERMON)
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({ sermon: ORPHAN_SERMON })
    expect(result.current?.modal).toBeNull()
  })

  test('opens the picker when the sermon belongs to exactly one playlist', async () => {
    const { result } = await renderPlayback()

    await act(async () => {
      result.current?.onSermonPress(ONE_PLAYLIST_SERMON)
    })

    expect(result.current?.modal).not.toBeNull()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('opens the picker for a favorites-only sermon', async () => {
    const { ctx, result } = await renderPlayback()
    const favoritesWithSermon: LocalPlaylistData = {
      id: FAVORITES_PLAYLIST.id,
      sermonIds: [ORPHAN_SERMON.id],
      sermons: [ORPHAN_SERMON],
      title: FAVORITES_PLAYLIST.title,
    }
    await act(async () => {
      myPlaylistsAtom(ctx, [favoritesWithSermon])
    })

    await act(async () => {
      result.current?.onSermonPress(ORPHAN_SERMON)
    })

    expect(result.current?.modal).not.toBeNull()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('opens the picker for a multi-playlist sermon and closes it on demand', async () => {
    const { result } = await renderPlayback()

    await act(async () => {
      result.current?.onSermonPress(MULTI_PLAYLIST_SERMON)
    })
    expect(result.current?.modal).not.toBeNull()

    await act(async () => {
      result.current?.closePicker()
    })
    expect(result.current?.modal).toBeNull()
  })

  test('the first row plays without a playlist and closes the picker', async () => {
    const { getByText, result } = await renderPlayback()

    await act(async () => {
      result.current?.onSermonPress(MULTI_PLAYLIST_SERMON)
    })
    await act(async () => {
      fireEvent.press(getByText(WITHOUT_PLAYLIST_TEXT))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({ sermon: MULTI_PLAYLIST_SERMON })
    expect(result.current?.modal).toBeNull()
  })
})
