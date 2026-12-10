import { createCtx } from '@reatom/framework'
import { act, fireEvent } from '@testing-library/react-native'
import { currentAudioAtom } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { playlistsMocks, sermonsMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { reportError } from 'shared/model/error-dialog'
import { useSermonLink } from './useSermonLink'

const SERMON_ID = '0f0e8d6c-1a2b-4c3d-9e8f-001122334455'
const OTHER_SERMON_ID = '11111111-2222-4333-8444-555555555555'
const PLAYLIST_ID = '22222222-3333-4444-8555-666666666666'
const AUDIO_URL = 'https://cdn.example/sermon.mp3'
const CURRENT_TITLE = 'Текущая проповедь'
const FETCHED_TITLE = 'Новая проповедь'
const CURRENT_ARTIST = 'Текущий автор'
const FETCHED_ARTIST = 'Новый автор'
const PLAYLIST_TITLE = 'Плейлист'
const REPLACE_TITLE = 'Заменить текущее воспроизведение?'
const REPLACE_LABEL = 'заменить:'
const NEW_LABEL = 'на:'
const PICKER_TITLE = 'Выберите плейлист'
const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'
const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'
const BACKDROP_TEST_ID = 'modal-backdrop'
const INVALID_LINK_MESSAGE = 'Ссылка на проповедь недействительна'
const OPEN_FAILED_MESSAGE = 'Не удалось открыть проповедь'

const mockSetParams = jest.fn()
const mockBack = jest.fn()
const mockCanGoBack = jest.fn(() => false)
const mockPlayNewSermon = jest.fn()
const mockOpenPlayerSheet = jest.fn()
const mockShowToast = jest.fn()
const mockFindOne = jest.fn()

let mockParams: { sermon?: string | string[] } = {}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({
    back: (...args: unknown[]) => mockBack(...args),
    canGoBack: () => mockCanGoBack(),
    setParams: (...args: unknown[]) => mockSetParams(...args),
  }),
}))

jest.mock('entities/player', () => {
  const { action, atom } = jest.requireActual('@reatom/framework')
  return {
    currentAudioAtom: atom(null, 'testCurrentAudioAtom'),
    openPlayerSheetAction: action(async () => {
      mockOpenPlayerSheet()
    }, 'openPlayerSheetMock'),
    usePlayNewSermon: () => mockPlayNewSermon,
  }
})

jest.mock('shared/api', () => ({
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindOne: (...args: unknown[]) => mockFindOne(...args),
    }),
  },
}))

jest.mock('shared/model', () => {
  const { action } = jest.requireActual('@reatom/framework')
  return {
    ...jest.requireActual('shared/model'),
    showToast: action((_ctx: unknown, message: string) => {
      mockShowToast(message)
    }, 'showToastMock'),
  }
})

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

const sermonData = (id: string): AudioPlayerData => ({
  artist: CURRENT_ARTIST,
  artwork: null,
  audioUrl: AUDIO_URL,
  id,
  title: CURRENT_TITLE,
})

const createPlaylistEntity = () => {
  const entity = playlistsMocks.getPlaylistControllerFindOneResponseMock({ id: PLAYLIST_ID })
  entity.title = PLAYLIST_TITLE
  entity.sermons = []
  return entity
}

const createSermonEntity = (id: string, withPlaylist = false) => {
  const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ id })
  entity.audioUrl = AUDIO_URL
  entity.artist = FETCHED_ARTIST
  entity.title = FETCHED_TITLE
  entity.playlists = withPlaylist ? [createPlaylistEntity()] : []
  return entity
}

const LinkProbe = () => {
  const { dialog, picker } = useSermonLink()
  return (
    <>
      {dialog}
      {picker}
    </>
  )
}

const renderLink = async ({
  currentAudio,
  sermon,
  shouldPlayFail = false,
}: {
  currentAudio?: AudioPlayerData
  sermon?: string | string[]
  shouldPlayFail?: boolean
}) => {
  mockParams = sermon === undefined ? {} : { sermon }
  const ctx = createCtx()
  if (currentAudio) currentAudioAtom(ctx, currentAudio)
  mockPlayNewSermon.mockImplementation(async ({ sermon: played }: { sermon: AudioPlayerData }) => {
    if (shouldPlayFail) throw new Error('player boom')
    currentAudioAtom(ctx, played)
  })

  const utils = await renderWithProviders(<LinkProbe />, { ctx })
  await act(async () => {})

  return { ...utils, ctx }
}

describe('useSermonLink', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockParams = {}
    mockCanGoBack.mockReturnValue(false)
    mockFindOne.mockImplementation(async (id: string) => createSermonEntity(id))
  })

  test('plays a linked sermon without a playlist, opens the player and clears the param', async () => {
    const { ctx } = await renderLink({ sermon: SERMON_ID })

    expect(mockFindOne).toHaveBeenCalledWith(SERMON_ID)
    expect(mockPlayNewSermon).toHaveBeenCalledWith({
      sermon: expect.objectContaining({ id: SERMON_ID }),
    })
    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(1)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(mockShowToast).not.toHaveBeenCalled()
    expect(ctx.get(currentAudioAtom)).toMatchObject({ id: SERMON_ID })
  })

  test('opens the player without replaying when the linked sermon is already current', async () => {
    await renderLink({ currentAudio: sermonData(SERMON_ID), sermon: SERMON_ID })

    expect(mockFindOne).not.toHaveBeenCalled()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(1)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
  })

  test('fetches the linked sermon before showing the replace dialog with both sermons', async () => {
    let resolveFetch: (value: unknown) => void = () => {}
    mockFindOne.mockReturnValueOnce(
      new Promise(resolve => {
        resolveFetch = resolve
      }),
    )

    const { getByText, queryByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    expect(mockFindOne).toHaveBeenCalledWith(SERMON_ID)
    expect(queryByText(REPLACE_TITLE)).toBeNull()

    await act(async () => {
      resolveFetch(createSermonEntity(SERMON_ID))
    })

    expect(getByText(REPLACE_TITLE)).toBeTruthy()
    expect(getByText(REPLACE_LABEL)).toBeTruthy()
    expect(getByText(NEW_LABEL)).toBeTruthy()
    expect(getByText(CURRENT_TITLE)).toBeTruthy()
    expect(getByText(CURRENT_ARTIST)).toBeTruthy()
    expect(getByText(FETCHED_TITLE)).toBeTruthy()
    expect(getByText(FETCHED_ARTIST)).toBeTruthy()
  })

  test('asks before replacing another sermon and cancelling only clears the param', async () => {
    const { getByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    expect(getByText(REPLACE_TITLE)).toBeTruthy()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()

    fireEvent.press(getByText(CANCEL_TEXT))

    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
    expect(mockOpenPlayerSheet).not.toHaveBeenCalled()
  })

  test('confirmation opens the playlist picker instead of playing immediately', async () => {
    const { getByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })

    expect(getByText(PICKER_TITLE)).toBeTruthy()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('plays without a playlist from the picker and opens the player', async () => {
    const { getByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })
    await act(async () => {
      fireEvent.press(getByText(WITHOUT_PLAYLIST_TEXT))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({
      sermon: expect.objectContaining({ id: SERMON_ID }),
    })
    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(1)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
  })

  test('plays inside the chosen playlist from the picker', async () => {
    mockFindOne.mockResolvedValueOnce(createSermonEntity(SERMON_ID, true))

    const { getByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })
    await act(async () => {
      fireEvent.press(getByText(PLAYLIST_TITLE))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({
      playlist: expect.objectContaining({ id: PLAYLIST_ID, title: PLAYLIST_TITLE }),
      sermon: expect.objectContaining({ id: SERMON_ID }),
    })
    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(1)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
  })

  test('dismissing the picker backdrop only clears the param', async () => {
    const { getByTestId, getByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })
    fireEvent.press(getByTestId(BACKDROP_TEST_ID))

    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
    expect(mockOpenPlayerSheet).not.toHaveBeenCalled()
  })

  test('shows an open-failed toast and clears the param when the fetch fails before replacing', async () => {
    mockFindOne.mockRejectedValueOnce(new Error('offline'))

    const { queryByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    expect(mockShowToast).toHaveBeenCalledWith(OPEN_FAILED_MESSAGE)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(queryByText(REPLACE_TITLE)).toBeNull()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('shows an invalid-link toast and clears a malformed link', async () => {
    await renderLink({ sermon: 'not-a-uuid' })

    expect(mockShowToast).toHaveBeenCalledWith(INVALID_LINK_MESSAGE)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(mockFindOne).not.toHaveBeenCalled()
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('shows an open-failed toast and clears the param when the fetch fails', async () => {
    mockFindOne.mockRejectedValueOnce(new Error('offline'))

    await renderLink({ sermon: SERMON_ID })

    expect(mockShowToast).toHaveBeenCalledWith(OPEN_FAILED_MESSAGE)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('shows an open-failed toast when the sermon has no audio url', async () => {
    mockFindOne.mockResolvedValueOnce({ ...createSermonEntity(SERMON_ID), audioUrl: null })

    await renderLink({ sermon: SERMON_ID })

    expect(mockShowToast).toHaveBeenCalledWith(OPEN_FAILED_MESSAGE)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('goes back after opening the player when the link created this screen', async () => {
    mockCanGoBack.mockReturnValue(true)

    await renderLink({ sermon: SERMON_ID })

    expect(mockBack).toHaveBeenCalledTimes(1)
    expect(mockBack.mock.invocationCallOrder[0]).toBeGreaterThan(
      mockOpenPlayerSheet.mock.invocationCallOrder[0],
    )
  })

  test('does not go back when the param arrives while the screen is already mounted', async () => {
    mockCanGoBack.mockReturnValue(true)
    const ctx = createCtx()
    mockPlayNewSermon.mockImplementation(async ({ sermon }: { sermon: AudioPlayerData }) => {
      currentAudioAtom(ctx, sermon)
    })

    const { rerender } = await renderWithProviders(<LinkProbe />, { ctx })
    await act(async () => {})

    mockParams = { sermon: SERMON_ID }
    await act(async () => {
      rerender(<LinkProbe />)
    })
    await act(async () => {})

    expect(mockPlayNewSermon).toHaveBeenCalled()
    expect(mockBack).not.toHaveBeenCalled()
  })

  test('re-opening the same link after the param was cleared runs the flow again', async () => {
    const { rerender } = await renderLink({
      currentAudio: sermonData(SERMON_ID),
      sermon: SERMON_ID,
    })

    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(1)

    mockParams = {}
    await act(async () => {
      rerender(<LinkProbe />)
    })
    await act(async () => {})

    mockParams = { sermon: SERMON_ID }
    await act(async () => {
      rerender(<LinkProbe />)
    })
    await act(async () => {})

    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(2)
    expect(mockSetParams).toHaveBeenCalledTimes(2)
  })

  test('reports a failed playback and still clears the param', async () => {
    await renderLink({ sermon: SERMON_ID, shouldPlayFail: true })

    expect(reportError).toHaveBeenCalledWith(expect.any(Error), OPEN_FAILED_MESSAGE)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
  })
})
