import { act, waitFor } from '@testing-library/react-native'
import { type APITypes } from 'shared/api'
import { preachersMocks, sermonsMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { useSermonFormController } from './useSermonFormController'

const mockCreate = jest.fn()
const mockUpdate = jest.fn()

jest.mock('shared/api', () => ({
  sermonsApi: {
    getSermons: () => ({
      sermonControllerCreate: mockCreate,
      sermonControllerUpdate: mockUpdate,
    }),
  },
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}))

const buildPreacher = (overrides: Partial<APITypes.PreacherEntity> = {}) =>
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: null,
    id: 'p1',
    name: 'Иоанн',
    ...overrides,
  })

const buildSermon = (overrides: Partial<APITypes.SermonEntity> = {}) =>
  sermonsMocks.getSermonControllerFindOneResponseMock({
    artist: 'Иоанн',
    artwork: '',
    audioUrl: null,
    book: null,
    chapter: null,
    cover: null,
    description: '',
    duration: null,
    playlists: [],
    preachers: [],
    textFileUrl: null,
    title: 'Сила веры',
    verse: null,
    youtubeUrl: null,
    ...overrides,
  })

describe('useSermonFormController preacher binding', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('create sends the selected preacher ids', async () => {
    const preacher = buildPreacher()
    mockCreate.mockResolvedValue(buildSermon())
    const { result } = await renderHookWithProviders(() =>
      useSermonFormController({ mode: 'create' }),
    )

    await act(async () => {
      result.current.onChange('title', 'Сила веры')
      result.current.onChange('artist', 'Иоанн')
      result.current.onTogglePreacher(preacher)
    })

    expect(result.current.values.selectedPreachers).toEqual([preacher])

    await act(async () => {
      await result.current.save()
    })

    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1))
    expect(mockCreate.mock.calls[0][0]).toMatchObject({ preacherIds: ['p1'] })
  })

  test('create omits preacherIds when the picker was untouched', async () => {
    mockCreate.mockResolvedValue(buildSermon())
    const { result } = await renderHookWithProviders(() =>
      useSermonFormController({ mode: 'create' }),
    )

    await act(async () => {
      result.current.onChange('title', 'Сила веры')
      result.current.onChange('artist', 'Иоанн')
    })

    await act(async () => {
      await result.current.save()
    })

    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1))
    expect(mockCreate.mock.calls[0][0]).not.toHaveProperty('preacherIds')
  })

  test('edit prefills selected preachers and omits preacherIds when untouched', async () => {
    const preacher = buildPreacher()
    mockUpdate.mockResolvedValue(buildSermon())
    const initial = buildSermon({ preachers: [preacher] })
    const { result } = await renderHookWithProviders(() =>
      useSermonFormController({ id: 's1', initial, mode: 'edit' }),
    )

    expect(result.current.values.selectedPreachers).toEqual([preacher])
    expect(result.current.values.preachersTouched).toBe(false)

    await act(async () => {
      await result.current.save()
    })

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1))
    expect(mockUpdate.mock.calls[0][1]).not.toHaveProperty('preacherIds')
  })

  test('edit sends an empty preacherIds array when the selection is cleared', async () => {
    const preacher = buildPreacher()
    mockUpdate.mockResolvedValue(buildSermon())
    const initial = buildSermon({ preachers: [preacher] })
    const { result } = await renderHookWithProviders(() =>
      useSermonFormController({ id: 's1', initial, mode: 'edit' }),
    )

    await act(async () => {
      result.current.onTogglePreacher(preacher)
    })

    expect(result.current.values.selectedPreachers).toEqual([])
    expect(result.current.values.preachersTouched).toBe(true)

    await act(async () => {
      await result.current.save()
    })

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1))
    expect(mockUpdate.mock.calls[0][1]).toMatchObject({ preacherIds: [] })
  })
})
