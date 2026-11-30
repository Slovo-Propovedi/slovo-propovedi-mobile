import { act, fireEvent, screen } from '@testing-library/react-native'
import { Keyboard, Platform } from 'react-native'
import { searchQueryAtom } from 'features/sermon-search/@x/barMorph'
import { createKeyDownEvent, installFakeDom } from 'shared/lib/testing'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { SearchPageField } from './SearchPageField'

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const CANCEL_LABEL = 'Закрыть поиск'
const dismissSpy = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})

const mockBack = jest.fn()
const mockNavigate = jest.fn()
const mockCreateDistinctValuesResponse = {
  artists: [],
  books: [],
}
let mockPathname = '/listen'

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-router', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    back: mockBack,
    canGoBack: () => true,
    navigate: mockNavigate,
  }),
}))

jest.mock('expo-intent-launcher', () => ({
  ResultCode: { Success: 0 },
  startActivityAsync: jest.fn(),
}))

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))

jest.mock('shared/api', () => ({
  mapAllSermonsResponse: jest.fn(),
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindAll: jest.fn(),
      sermonControllerGetDistinctValues: jest
        .fn()
        .mockResolvedValue(mockCreateDistinctValuesResponse),
    }),
  },
}))

const renderField = async () => await renderWithProviders(<SearchPageField />)

describe('<SearchPageField>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = '/listen'
    searchQueryAtom(getSharedTestCtx(), '')
  })

  test('does not leave the search route on Escape while another tab is active', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderField()

      await act(async () => {
        dom.dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(mockBack).not.toHaveBeenCalled()
      expect(mockNavigate).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('leaves the search route on Escape when the search route is active', async () => {
    mockPathname = '/search'
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderField()

      await act(async () => {
        dom.dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(mockBack).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('forwards focus changes through the optional onFocusChange prop', async () => {
    const onFocusChange = jest.fn()
    await renderWithProviders(<SearchPageField onFocusChange={onFocusChange} />)
    const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    expect(onFocusChange).toHaveBeenLastCalledWith(true)

    await act(async () => {
      fireEvent(input, 'blur')
    })
    expect(onFocusChange).toHaveBeenLastCalledWith(false)
  })

  test('clears the query and dismisses the keyboard from the cancel button', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    await renderField()

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })
    await fireEvent.press(screen.getByLabelText(CANCEL_LABEL))

    expect(ctx.get(searchQueryAtom)).toBe('')
    expect(dismissSpy).toHaveBeenCalledTimes(1)
  })

  test('forwards the keyboard submit to the page owner', async () => {
    const onSubmit = jest.fn()
    await renderWithProviders(<SearchPageField onSubmit={onSubmit} />)

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'submitEditing')
    })

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  test('shows the submitted query with its scope context when unfocused', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    await renderWithProviders(<SearchPageField isSubmitted contextLabel='Слушать' />, { ctx })

    expect(screen.getByText(/в Слушать/, { includeHiddenElements: true })).toBeTruthy()
  })
})
