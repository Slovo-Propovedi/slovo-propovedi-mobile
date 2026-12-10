import { createCtx } from '@reatom/framework'
import { act, fireEvent } from '@testing-library/react-native'
import { currentAudioAtom } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { sermonsMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { useSermonLink } from './useSermonLink'

const SERMON_ID = '0f0e8d6c-1a2b-4c3d-9e8f-001122334455'
const OTHER_SERMON_ID = '11111111-2222-4333-8444-555555555555'
const AUDIO_URL = 'https://cdn.example/sermon.mp3'
const TITLE = 'Слово'
const REPLACE_TITLE = 'Заменить текущее воспроизведение?'
const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'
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

const sermonData = (id: string): AudioPlayerData => ({
  artist: 'Автор',
  artwork: null,
  audioUrl: AUDIO_URL,
  id,
  title: TITLE,
})

const createSermonEntity = (id: string) => {
  const entity = sermonsMocks.getSermonControllerFindOneResponseMock({ id })
  entity.audioUrl = AUDIO_URL
  entity.playlists = []
  return entity
}

const LinkProbe = () => useSermonLink().dialog

const renderLink = async ({
  currentAudio,
  sermon,
}: {
  currentAudio?: AudioPlayerData
  sermon?: string | string[]
}) => {
  mockParams = sermon === undefined ? {} : { sermon }
  const ctx = createCtx()
  if (currentAudio) currentAudioAtom(ctx, currentAudio)
  mockPlayNewSermon.mockImplementation(async ({ sermon: played }: { sermon: AudioPlayerData }) => {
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

  test('replaces the current playback after confirmation', async () => {
    const { getByText } = await renderLink({
      currentAudio: sermonData(OTHER_SERMON_ID),
      sermon: SERMON_ID,
    })

    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({
      sermon: expect.objectContaining({ id: SERMON_ID }),
    })
    expect(mockOpenPlayerSheet).toHaveBeenCalledTimes(1)
    expect(mockSetParams).toHaveBeenCalledWith({ sermon: undefined })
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
})
