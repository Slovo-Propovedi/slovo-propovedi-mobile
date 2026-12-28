import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useSearchNavigation } from './useSearchNavigation'

const mockPush = jest.fn()

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

const PREACHER_ID = 'preacher-uuid'
const ARTIST = 'Вовк Андрей Александрович'

describe('useSearchNavigation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('opens the preacher page inside search by uuid', async () => {
    const { result } = await renderHookWithProviders(() => useSearchNavigation())

    result.current.navigateToPreacher({ preacher: PREACHER_ID })

    expect(mockPush).toHaveBeenCalledWith({
      params: { preacher: PREACHER_ID },
      pathname: '/search/preacher-playlist',
    })
  })

  test('keeps the artist fallback target on the search preacher route', async () => {
    const { result } = await renderHookWithProviders(() => useSearchNavigation())

    result.current.navigateToPreacher({ artist: ARTIST })

    expect(mockPush).toHaveBeenCalledWith({
      params: { artist: ARTIST },
      pathname: '/search/preacher-playlist',
    })
  })
})
