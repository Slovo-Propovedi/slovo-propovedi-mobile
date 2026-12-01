import { act, fireEvent, waitFor } from '@testing-library/react-native'
import * as IntentLauncher from 'expo-intent-launcher'
import { Keyboard, Platform, StyleSheet, TextInput } from 'react-native'
import { sermonsMocks } from 'shared/api/generated'
import { createKeyDownEvent, installFakeDom } from 'shared/lib/testing'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { showInfo } from 'shared/model/info-dialog'
import { setBarCollapsed } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'
import {
  isSearchOpenAtom,
  searchInputRequestAtom,
  searchQueryAtom,
  typeSearchInput,
} from '../model'
import { distinctValuesAtom } from '../model-distinctValues'
import { focusSearchInput, searchFocusRequestAtom } from '../model-searchField'
import { resetSearchSession } from '../model-session'
import { SearchBar } from './SearchBar'

// Jest hoists mock factories above imports, so the factory may only reference
// `mock`-prefixed bindings. This alias keeps the namespace import intact.
const mockCreateDistinctValuesResponse =
  sermonsMocks.getSermonControllerGetDistinctValuesResponseMock
const mockRouterBack = jest.fn()
const mockRouterNavigate = jest.fn()

jest.mock('expo-router', () => ({
  usePathname: () => '/',
  useRouter: () => ({
    back: (...args: unknown[]) => mockRouterBack(...args),
    canGoBack: () => true,
    navigate: (...args: unknown[]) => mockRouterNavigate(...args),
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

const CLEAR_LABEL = 'Очистить'
const MIC_LABEL = 'Голосовой ввод'
const VOICE_UNAVAILABLE_MESSAGE = 'Голосовой ввод недоступен на этом устройстве'
const mockedShowInfo = showInfo as jest.MockedFunction<typeof showInfo>
const mockedStartActivityAsync = IntentLauncher.startActivityAsync as jest.MockedFunction<
  typeof IntentLauncher.startActivityAsync
>
const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const IVAN_ZLATOUST = 'Иван Златоуст'
const DISTINCT_VALUES = sermonsMocks.getSermonControllerGetDistinctValuesResponseMock({
  artists: [IVAN_ZLATOUST, 'Иоанн Кронштадтский'],
  books: ['Матфея', 'Иоанна'],
})

const flushAnimationFrame = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

let addListenerSpy: jest.SpyInstance

// The file now uses ONE shared context, so every test must start from the same
// clean search session the per-test contexts used to provide.
beforeEach(() => {
  const ctx = getSharedTestCtx()

  mockRouterBack.mockClear()
  mockRouterNavigate.mockClear()
  searchQueryAtom(ctx, '')
  searchInputRequestAtom(ctx, null)
  searchFocusRequestAtom(ctx, 0)
  isSearchOpenAtom(ctx, false)
  distinctValuesAtom(ctx, null)
  setBarCollapsed(ctx, false)
})

describe('<SearchBar>', () => {
  beforeEach(() => {
    addListenerSpy = jest.spyOn(Keyboard, 'addListener')
  })

  afterEach(() => {
    addListenerSpy.mockRestore()
  })

  test('renders the input and updates the query while typing', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })

    await fireEvent.changeText(getByPlaceholderText(SEARCH_PLACEHOLDER), 'вера')

    expect(ctx.get(searchQueryAtom)).toBe('вера')
  })

  test('keeps the same input field across query atom updates', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      searchQueryAtom(ctx, 'вера')
    })

    // A remount would replace the host node and drop the caret/focus on web.
    expect(getByPlaceholderText(SEARCH_PLACEHOLDER)).toBe(input)
  })

  test('keeps the latest typed text when the query atom lags behind an async render', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await fireEvent.changeText(input, 'ве')
    await fireEvent.changeText(input, 'вер')
    await waitFor(() => expect(input.props.value).toBe('вер'))

    // Simulate the async race: the atom still holds the old query while a
    // response-driven re-render happens. The visible text must not follow it.
    await act(async () => {
      searchQueryAtom(ctx, 'ве')
    })
    expect(input.props.value).toBe('вер')
  })

  test('initializes the input from the saved query when it mounts', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })

    expect(getByPlaceholderText(SEARCH_PLACEHOLDER).props.value).toBe('вера')
  })

  test('shows externally typed text (onboarding tour) in the visible input', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      typeSearchInput(ctx, 'л')
    })
    await waitFor(() => expect(input.props.value).toBe('л'))

    await act(async () => {
      typeSearchInput(ctx, 'ли')
    })
    await waitFor(() => expect(input.props.value).toBe('ли'))
  })

  test('does not replay an earlier external typing request when it mounts', async () => {
    const ctx = getSharedTestCtx()
    typeSearchInput(ctx, 'лицемерие')
    searchQueryAtom(ctx, '')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })

    expect(getByPlaceholderText(SEARCH_PLACEHOLDER).props.value).toBe('')
  })

  test('clearing resets both the visible input and the query atom', async () => {
    const ctx = getSharedTestCtx()
    const { getByLabelText, getByPlaceholderText } = await renderWithProviders(<SearchBar />, {
      ctx,
    })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await fireEvent.changeText(input, 'вера')
    await waitFor(() => expect(input.props.value).toBe('вера'))

    await fireEvent.press(getByLabelText(CLEAR_LABEL))

    await waitFor(() => expect(input.props.value).toBe(''))
    expect(ctx.get(searchQueryAtom)).toBe('')
  })

  test('does not focus the input on mount so the keyboard waits for a tap', async () => {
    const ctx = getSharedTestCtx()
    isSearchOpenAtom(ctx, true)
    const focusMock = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus
    focusMock.mockClear()

    await renderWithProviders(<SearchBar />, { ctx })
    await flushAnimationFrame()

    expect(focusMock).not.toHaveBeenCalled()
  })

  test('does not replay a stale focus request on remount', async () => {
    const ctx = getSharedTestCtx()
    isSearchOpenAtom(ctx, true)
    // The atom keeps the last nonce after the request was handled; mounting the
    // bar again must not focus from that stale value.
    focusSearchInput(ctx)
    const focusMock = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus
    focusMock.mockClear()

    await renderWithProviders(<SearchBar />, { ctx })
    await flushAnimationFrame()

    expect(focusMock).not.toHaveBeenCalled()

    await act(async () => {
      focusSearchInput(ctx)
    })

    expect(focusMock).toHaveBeenCalledTimes(1)
  })

  test('does not steal focus while search is closed', async () => {
    const ctx = getSharedTestCtx()
    const focusMock = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus
    focusMock.mockClear()

    await renderWithProviders(<SearchBar />, { ctx })
    await flushAnimationFrame()

    // A request that arrives while the field is invisible is consumed without
    // focusing: the closed bar must never raise the keyboard behind the UI.
    await act(async () => {
      focusSearchInput(ctx)
    })

    expect(focusMock).not.toHaveBeenCalled()
  })

  test('focuses the input when the open pill requests focus from a surface tap', async () => {
    const ctx = getSharedTestCtx()
    isSearchOpenAtom(ctx, true)
    const focusMock = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus
    await renderWithProviders(<SearchBar />, { ctx })
    focusMock.mockClear()

    await act(async () => {
      focusSearchInput(ctx)
    })

    expect(focusMock).toHaveBeenCalledTimes(1)
  })

  test('clearing the query keeps the input focused for continued typing', async () => {
    const ctx = getSharedTestCtx()
    const focusMock = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus
    const { getByLabelText, getByPlaceholderText } = await renderWithProviders(<SearchBar />, {
      ctx,
    })

    await fireEvent.changeText(getByPlaceholderText(SEARCH_PLACEHOLDER), 'вера')
    focusMock.mockClear()

    await fireEvent.press(getByLabelText(CLEAR_LABEL))

    expect(focusMock).toHaveBeenCalledTimes(1)
  })

  test('suppresses the browser focus outline on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { getByPlaceholderText } = await renderWithProviders(<SearchBar />)
      const style = StyleSheet.flatten(getByPlaceholderText(SEARCH_PLACEHOLDER).props.style)

      expect(style.outlineWidth).toBe(0)
      expect(style.outlineColor).toBe('transparent')
    } finally {
      restorePlatform.restore()
    }
  })

  test('draws no accent ring around the focused field', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })

    const style = StyleSheet.flatten(input.props.style)

    expect(style.borderColor).not.toBe('#f16031')
    expect(style.borderWidth ?? 0).toBe(0)
  })

  test('stretches across the header so the input fills the row', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })

    expect(getByPlaceholderText(SEARCH_PLACEHOLDER).parent).toHaveStyle({ flex: 1 })
  })

  test('lets the input shrink inside the pill instead of keeping its intrinsic web width', async () => {
    const ctx = getSharedTestCtx()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const inputStyle = StyleSheet.flatten(getByPlaceholderText(SEARCH_PLACEHOLDER).props.style)

    // react-native-web makes flex items `min-width: auto`, so an input with a
    // default DOM width pushes the mic past the pill's right edge on narrow
    // phones. `minWidth: 0` lets the flex row actually shrink the field.
    expect(inputStyle).toMatchObject({ flex: 1, minWidth: 0 })
  })

  test('keeps the mic compact so the 48dp minimum width cannot overflow the pill', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { getByLabelText } = await renderWithProviders(<SearchBar />)
      const micStyle = StyleSheet.flatten(getByLabelText(MIC_LABEL).props.style)

      // The 48dp target comes from padding + hitSlop, not from a min-width
      // that would reserve a whole touch target inside a narrow pill.
      expect(micStyle).toMatchObject({ minWidth: 0, paddingHorizontal: INDENTS.low })
    } finally {
      restorePlatform.restore()
    }
  })

  test('clears the query via the clear button', async () => {
    const ctx = getSharedTestCtx()
    isSearchOpenAtom(ctx, true)
    searchQueryAtom(ctx, 'вера')
    const { getByLabelText } = await renderWithProviders(<SearchBar />, { ctx })

    await fireEvent.press(getByLabelText(CLEAR_LABEL))

    expect(ctx.get(searchQueryAtom)).toBe('')
  })

  test('hides the inline clear chip while the query is empty', async () => {
    const ctx = getSharedTestCtx()
    const { queryByLabelText } = await renderWithProviders(<SearchBar />, { ctx })

    expect(queryByLabelText(CLEAR_LABEL)).toBeNull()
  })

  test('shows the mic while the query is empty and swaps it for the clear chip once text is typed', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const ctx = getSharedTestCtx()
      const { getByLabelText, getByPlaceholderText, queryByLabelText } = await renderWithProviders(
        <SearchBar />,
        { ctx },
      )

      expect(getByLabelText(MIC_LABEL)).toBeTruthy()

      await fireEvent.changeText(getByPlaceholderText(SEARCH_PLACEHOLDER), 'вера')

      expect(queryByLabelText(MIC_LABEL)).toBeNull()
      expect(getByLabelText(CLEAR_LABEL)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('reports focus changes so the island can show its external close circle', async () => {
    const ctx = getSharedTestCtx()
    const onFocusChange = jest.fn()
    const { getByPlaceholderText } = await renderWithProviders(
      <SearchBar onFocusChange={onFocusChange} />,
      { ctx },
    )
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    expect(onFocusChange).toHaveBeenLastCalledWith(true)

    await act(async () => {
      fireEvent(input, 'blur')
    })
    expect(onFocusChange).toHaveBeenLastCalledWith(false)
  })

  test('reports focus when an external focus request is applied', async () => {
    const ctx = getSharedTestCtx()
    isSearchOpenAtom(ctx, true)
    const onFocusChange = jest.fn()
    await renderWithProviders(<SearchBar onFocusChange={onFocusChange} />, { ctx })

    await act(async () => {
      focusSearchInput(ctx)
    })

    // The route-entry autofocus focuses the native input without a user
    // gesture, so the page field must learn about it through the same channel
    // as a tap: otherwise the cancel circle stays hidden under a live caret.
    expect(onFocusChange).toHaveBeenLastCalledWith(true)
  })

  test('Escape on web clears the query and keeps the search open when the query is non-empty', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      searchQueryAtom(ctx, 'вера')
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(ctx.get(searchQueryAtom)).toBe('')
      expect(ctx.get(isSearchOpenAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on web with an empty query closes the search route', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      const blurMock = (TextInput as unknown as { prototype: { blur: jest.Mock } }).prototype.blur
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(ctx.get(searchQueryAtom)).toBe('')
      expect(blurMock).toHaveBeenCalled()
      expect(mockRouterBack).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held does not clear or close the search', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      searchQueryAtom(ctx, 'вера')
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(ctx.get(searchQueryAtom)).toBe('вера')
      expect(ctx.get(isSearchOpenAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on native does not clear or close the search', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      searchQueryAtom(ctx, 'вера')
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(ctx.get(searchQueryAtom)).toBe('вера')
      expect(ctx.get(isSearchOpenAtom)).toBe(true)
    } finally {
      restore()
    }
  })

  test('shows suggestions again after typing a new query following a selection', async () => {
    const ctx = getSharedTestCtx()
    distinctValuesAtom(ctx, DISTINCT_VALUES)
    const { getByPlaceholderText, getByRole, queryByRole } = await renderWithProviders(
      <SearchBar />,
      { ctx },
    )
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    await fireEvent.changeText(input, 'иван')
    await fireEvent.press(getByRole('button', { name: /Иван Златоуст/ }))
    expect(queryByRole('button', { name: /Иван Златоуст/ })).toBeNull()

    await fireEvent.changeText(input, 'мат')
    expect(getByRole('button', { name: /Матфея/ })).toBeTruthy()
  })

  test('blurs the input when the keyboard hides', async () => {
    const ctx = getSharedTestCtx()
    const blurMock = (TextInput as unknown as { prototype: { blur: jest.Mock } }).prototype.blur
    blurMock.mockClear()

    await renderWithProviders(<SearchBar />, { ctx })

    const hideCall = addListenerSpy.mock.calls.find(
      ([eventName]) => eventName === 'keyboardDidHide',
    )
    expect(hideCall).toBeDefined()

    blurMock.mockClear()
    await act(async () => {
      hideCall?.[1]()
    })

    expect(blurMock).toHaveBeenCalledTimes(1)
  })

  test('blurs the field when the pill hides it', async () => {
    const ctx = getSharedTestCtx()
    isSearchOpenAtom(ctx, true)
    const blurMock = (TextInput as unknown as { prototype: { blur: jest.Mock } }).prototype.blur
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    blurMock.mockClear()

    await act(async () => {
      setBarCollapsed(ctx, true)
    })

    // A hidden field must release focus: otherwise the keyboard stays up over
    // the collapsed row and its first tap is consumed by the focus handoff.
    expect(blurMock).toHaveBeenCalledTimes(1)
  })

  test('shows the submitted query and its context in place of the input when unfocused', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByText } = await renderWithProviders(
      <SearchBar isSubmitted contextLabel='Слушать' />,
      { ctx },
    )

    expect(getByText(/вера/, { includeHiddenElements: true })).toBeTruthy()
    expect(getByText(/в Слушать/, { includeHiddenElements: true })).toBeTruthy()
    // The label replaces the text of the fixed island-height field: cap its growth so a
    // large system font never spills over the field edge.
    expect(getByText(/вера/, { includeHiddenElements: true }).props.maxFontSizeMultiplier).toBe(1.2)
    expect(
      getByText(/в Слушать/, { includeHiddenElements: true }).props.maxFontSizeMultiplier,
    ).toBe(1.2)
  })

  test('does not show the submitted overlay while the input is focused', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText, queryByText } = await renderWithProviders(
      <SearchBar isSubmitted contextLabel='Слушать' />,
      { ctx },
    )

    await act(async () => {
      fireEvent(getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })

    expect(queryByText(/вера/, { includeHiddenElements: true })).toBeNull()
  })

  test('hides the submitted label from screen readers so the field is announced once', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByTestId } = await renderWithProviders(
      <SearchBar isSubmitted contextLabel='Слушать' />,
      { ctx },
    )

    // The opacity-0 input underneath stays mounted and is the real a11y target;
    // the visual overlay must be invisible to assistive tech to avoid announcing
    // the same query twice.
    const overlay = getByTestId('submitted-label-fade', { includeHiddenElements: true }).parent

    expect(overlay?.props.accessible).toBe(false)
    expect(overlay?.props.importantForAccessibility).toBe('no-hide-descendants')
  })

  test('renders the field text and submitted label in large semibold type', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText, getByText } = await renderWithProviders(
      <SearchBar isSubmitted contextLabel='Слушать' />,
      { ctx },
    )

    const inputStyle = StyleSheet.flatten(getByPlaceholderText(SEARCH_PLACEHOLDER).props.style)
    const queryStyle = StyleSheet.flatten(
      getByText(/вера/, { includeHiddenElements: true }).props.style,
    )

    expect(inputStyle).toMatchObject({ fontSize: FONT_SIZES.lg, fontWeight: '600' })
    expect(queryStyle).toMatchObject({ fontSize: FONT_SIZES.lg, fontWeight: '600' })
  })

  test('clips the submitted label instead of ellipsizing it', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByText } = await renderWithProviders(
      <SearchBar isSubmitted contextLabel='Слушать' />,
      { ctx },
    )

    const query = getByText(/вера/, { includeHiddenElements: true })
    const suffix = getByText(/Слушать/, { includeHiddenElements: true })

    // No ellipsis character anywhere: the row clips and the trailing edge is
    // masked by the same fade the mini player uses.
    expect(query.props.ellipsizeMode).toBe('clip')
    expect(suffix.props.ellipsizeMode).toBe('clip')
    expect(query.props.numberOfLines).toBe(1)
    expect(suffix.props.numberOfLines).toBe(1)
  })

  test('calls onSubmit when the submit event fires', async () => {
    const ctx = getSharedTestCtx()
    const onSubmit = jest.fn()
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar onSubmit={onSubmit} />, {
      ctx,
    })

    await act(async () => {
      fireEvent(getByPlaceholderText(SEARCH_PLACEHOLDER), 'submitEditing')
    })

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  test('selects the whole query when a submitted non-empty field gains focus', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar isSubmitted />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })

    expect(input.props.selection).toEqual({ end: 4, start: 0 })
  })

  test('keeps the caret on refocus of an unsubmitted query', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })

    // The query is still being composed: selecting it all on refocus would
    // replace the user's text on the next keystroke.
    expect(input.props.selection).toBeUndefined()
  })

  test('clears the select-all selection on blur so the caret behaves normally afterwards', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar isSubmitted />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    expect(input.props.selection).toEqual({ end: 4, start: 0 })

    await act(async () => {
      fireEvent(input, 'blur')
    })

    expect(input.props.selection).toBeUndefined()
  })

  test('clears the select-all selection when the text changes', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar isSubmitted />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    expect(input.props.selection).toEqual({ end: 4, start: 0 })

    await fireEvent.changeText(input, 'вера в')

    expect(input.props.selection).toBeUndefined()
  })

  test('releases the select-all range when the input reports a caret move', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar isSubmitted />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    expect(input.props.selection).toEqual({ end: 4, start: 0 })

    await act(async () => {
      fireEvent(input, 'selectionChange', { nativeEvent: { selection: { end: 2, start: 2 } } })
    })

    // Released: the platform caret keeps the tapped spot instead of the next
    // tap re-selecting the whole query.
    expect(input.props.selection).toBeUndefined()
  })

  test('re-applies the select-all range once on a later refocus', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { getByPlaceholderText } = await renderWithProviders(<SearchBar isSubmitted />, { ctx })
    const input = getByPlaceholderText(SEARCH_PLACEHOLDER)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    await act(async () => {
      fireEvent(input, 'selectionChange', { nativeEvent: { selection: { end: 2, start: 2 } } })
    })
    expect(input.props.selection).toBeUndefined()

    await act(async () => {
      fireEvent(input, 'blur')
    })
    await act(async () => {
      fireEvent(input, 'focus')
    })

    expect(input.props.selection).toEqual({ end: 4, start: 0 })
  })
})

const RECOGNIZED_PHRASE = 'привет мир'

const speechInstances: WebSpeechRecognitionStub[] = []

const buildFinalSpeechResult = () => ({
  resultIndex: 0,
  results: [Object.assign([{ transcript: RECOGNIZED_PHRASE }], { isFinal: true })],
})

class WebSpeechRecognitionStub {
  public constructor() {
    speechInstances.push(this)
  }

  public abort = jest.fn()
  public continuous = true
  public interimResults = true
  public lang = ''
  public maxAlternatives = 3
  public onend: (() => void) | null = null
  public onerror: ((event: { error?: string }) => void) | null = null
  public onresult: ((event: unknown) => void) | null = null
  public start = jest.fn()
  public stop = jest.fn()
}

describe('<SearchBar> voice input availability', () => {
  beforeEach(() => {
    mockedShowInfo.mockClear()
    mockedStartActivityAsync.mockClear()
    speechInstances.length = 0
  })

  test('renders the mic while the query is empty on web without the Speech Recognition API', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      Reflect.deleteProperty(global, 'SpeechRecognition')
      Reflect.deleteProperty(global, 'webkitSpeechRecognition')
      const { getByLabelText } = await renderWithProviders(<SearchBar />)

      expect(getByLabelText(MIC_LABEL)).toBeTruthy()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('shows the info dialog instead of starting recognition when voice input is unsupported', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    try {
      const { getByLabelText } = await renderWithProviders(<SearchBar />)

      await fireEvent.press(getByLabelText(MIC_LABEL))

      expect(mockedShowInfo).toHaveBeenCalledWith(VOICE_UNAVAILABLE_MESSAGE)
      expect(mockedStartActivityAsync).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('starts Web Speech recognition when the browser supports it', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      Reflect.set(dom.window, 'SpeechRecognition', WebSpeechRecognitionStub)

      const { getByLabelText } = await renderWithProviders(<SearchBar />)

      await fireEvent.press(getByLabelText(MIC_LABEL))

      expect(speechInstances).toHaveLength(1)
      expect(speechInstances[0]?.start).toHaveBeenCalledTimes(1)
      expect(mockedShowInfo).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('writes the recognized phrase into the query through the local input path', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      Reflect.set(dom.window, 'SpeechRecognition', WebSpeechRecognitionStub)
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      const { getByLabelText, getByPlaceholderText } = await renderWithProviders(<SearchBar />, {
        ctx,
      })

      await fireEvent.press(getByLabelText(MIC_LABEL))
      await act(async () => {
        speechInstances[0]?.onresult?.(buildFinalSpeechResult())
      })

      expect(getByPlaceholderText(SEARCH_PLACEHOLDER).props.value).toBe(RECOGNIZED_PHRASE)
      expect(ctx.get(searchQueryAtom)).toBe(RECOGNIZED_PHRASE)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('aborts the live recognizer when the search session resets', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      Reflect.set(dom.window, 'SpeechRecognition', WebSpeechRecognitionStub)
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      const { getByLabelText } = await renderWithProviders(<SearchBar />, { ctx })

      await fireEvent.press(getByLabelText(MIC_LABEL))
      await act(async () => {
        await resetSearchSession(ctx)
      })

      expect(speechInstances[0]?.abort).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('aborts the live recognizer when the field blurs', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      Reflect.set(dom.window, 'SpeechRecognition', WebSpeechRecognitionStub)
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      const { getByLabelText, getByPlaceholderText } = await renderWithProviders(<SearchBar />, {
        ctx,
      })

      await fireEvent.press(getByLabelText(MIC_LABEL))
      await fireEvent(getByPlaceholderText(SEARCH_PLACEHOLDER), 'blur')

      expect(speechInstances[0]?.abort).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })
})

describe('<SearchBar> web Escape without input focus', () => {
  test('Escape on document clears the query and keeps the search open when the query is non-empty', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      searchQueryAtom(ctx, 'вера')
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(ctx.get(searchQueryAtom)).toBe('')
      expect(ctx.get(isSearchOpenAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on document with an empty query closes the search route', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      const blurMock = (TextInput as unknown as { prototype: { blur: jest.Mock } }).prototype.blur
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(ctx.get(searchQueryAtom)).toBe('')
      expect(blurMock).toHaveBeenCalled()
      expect(mockRouterBack).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held on document does not clear or close the search', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      isSearchOpenAtom(ctx, true)
      searchQueryAtom(ctx, 'вера')
      await renderWithProviders(<SearchBar />, { ctx })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(ctx.get(searchQueryAtom)).toBe('вера')
      expect(ctx.get(isSearchOpenAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})
