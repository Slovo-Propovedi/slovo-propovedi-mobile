import { preacherHandoffAtom } from 'entities/preacher'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useSearchNavigation } from './useSearchNavigation'

const mockPush = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

const PREACHER_ID = 'preacher-uuid'
const ARTIST = 'Вовк Андрей Александрович'
const PREACHER_PATH = '/search/preacher-playlist'

describe('useSearchNavigation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('opens the preacher page inside search by uuid', async () => {
    const { result } = await renderHookWithProviders(() => useSearchNavigation())

    result.current.navigateToPreacher({ preacher: PREACHER_ID })

    expect(mockPush).toHaveBeenCalledWith({
      params: { preacher: PREACHER_ID },
      pathname: PREACHER_PATH,
    })
  })

  test('keeps the artist fallback target on the search preacher route', async () => {
    const { result } = await renderHookWithProviders(() => useSearchNavigation())

    result.current.navigateToPreacher({ artist: ARTIST })

    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: ARTIST },
      pathname: PREACHER_PATH,
    })
  })

  test('remembers the handed-off preacher identity before opening the route', async () => {
    const identity = { avatar: null, id: PREACHER_ID, name: ARTIST }
    const { ctx, result } = await renderHookWithProviders(() => useSearchNavigation())

    result.current.navigateToPreacher({ identity, preacher: PREACHER_ID })

    expect(ctx.get(preacherHandoffAtom)[PREACHER_ID]).toEqual(identity)
    expect(mockPush).toHaveBeenCalledWith({
      params: { preacher: PREACHER_ID },
      pathname: PREACHER_PATH,
    })
  })
})
