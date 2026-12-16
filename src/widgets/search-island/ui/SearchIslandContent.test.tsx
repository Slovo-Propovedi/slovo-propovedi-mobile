import { act, fireEvent } from '@testing-library/react-native'
import { StyleSheet, TextInput } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { type TestInstance } from 'test-renderer'
import { isSearchOpenAtom } from 'features/sermon-search'
import { sermonsMocks } from 'shared/api/generated'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { setBarCollapsed } from 'shared/ui/layout'
import { SearchIslandContent } from './SearchIslandContent'

// Jest hoists mock factories above imports, so the factory may only reference
// `mock`-prefixed bindings. This alias keeps the namespace import intact.
const mockCreateDistinctValuesResponse =
  sermonsMocks.getSermonControllerGetDistinctValuesResponseMock

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()) }),
  usePathname: () => '/',
  useRouter: () => ({
    back: jest.fn(),
    canGoBack: () => true,
    navigate: jest.fn(),
  }),
}))

jest.mock('shared/api', () => ({
  mapAllSermonsResponse: jest.fn(),
  sermonsApi: {
    getSermons: () => ({
      sermonControllerFindAll: jest.fn(),
      sermonControllerGetDistinctValues: jest
        .fn()
        .mockResolvedValue(mockCreateDistinctValuesResponse()),
    }),
  },
}))

jest.mock('expo-intent-launcher', () => ({
  ResultCode: { Success: 0 },
  startActivityAsync: jest.fn(),
}))

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const SEARCH_LABEL = 'Поиск'
const MIC_LABEL = 'Голосовой ввод'

const focusMock = () =>
  (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus

const renderContent = async (isVisible: boolean) => {
  const onFocusChange = jest.fn()
  const onOpenSearch = jest.fn()
  const result = await renderWithProviders(
    <SearchIslandContent
      isVisible={isVisible}
      onOpenSearch={onOpenSearch}
      onFocusChange={onFocusChange}
      openProgress={makeMutable(isVisible ? 1 : 0)}
    />,
  )

  return { ...result, onFocusChange, onOpenSearch }
}

// The content wrapper is the animated node carrying the crossfade opacity; the
// input lives inside it, so walking up from the field finds the row's gate.
const findContentWrapper = (input: TestInstance): TestInstance => {
  let current: null | TestInstance = input

  while (current !== null) {
    if ('opacity' in StyleSheet.flatten(current.props.style)) return current

    current = current.parent
  }

  throw new Error('Search content wrapper not found')
}

describe('<SearchIslandContent>', () => {
  beforeEach(async () => {
    const ctx = getSharedTestCtx()
    await act(async () => {
      isSearchOpenAtom(ctx, false)
      setBarCollapsed(ctx, false)
    })
  })

  test('pressing the mic does not request focus', async () => {
    const ctx = getSharedTestCtx()
    await act(async () => {
      isSearchOpenAtom(ctx, true)
    })
    const { getByLabelText } = await renderContent(true)
    const focus = focusMock()
    focus.mockClear()

    await fireEvent.press(getByLabelText(MIC_LABEL))

    expect(focus).not.toHaveBeenCalled()
  })

  test('lays the content over the row and lets its gaps fall through', async () => {
    const ctx = getSharedTestCtx()
    await act(async () => {
      isSearchOpenAtom(ctx, true)
    })
    const { getByPlaceholderText } = await renderContent(true)
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER, { includeHiddenElements: true })

    expect(findContentWrapper(input).props.pointerEvents).toBe('box-none')
  })

  test('keeps the hidden field and its mic out of the keyboard tab order', async () => {
    const { getByLabelText, getByPlaceholderText } = await renderContent(false)

    expect(
      getByPlaceholderText(SEARCH_PLACEHOLDER, { includeHiddenElements: true }).props.tabIndex,
    ).toBe(-1)
    expect(getByLabelText(MIC_LABEL, { includeHiddenElements: true }).props.tabIndex).toBe(-1)
  })

  test('restores the field to the keyboard tab order when the island opens', async () => {
    const ctx = getSharedTestCtx()
    await act(async () => {
      isSearchOpenAtom(ctx, true)
    })
    const { getByPlaceholderText } = await renderContent(true)

    expect(getByPlaceholderText(SEARCH_PLACEHOLDER).props.tabIndex).toBeUndefined()
  })

  test('opens search from the closed circle without focusing the field', async () => {
    const { getByRole, onOpenSearch } = await renderContent(false)
    const focus = focusMock()
    focus.mockClear()

    await fireEvent.press(getByRole('button', { name: SEARCH_LABEL }))

    expect(onOpenSearch).toHaveBeenCalledTimes(1)
    // Opening search must never raise the keyboard: the user taps the field.
    expect(focus).not.toHaveBeenCalled()
  })
})
