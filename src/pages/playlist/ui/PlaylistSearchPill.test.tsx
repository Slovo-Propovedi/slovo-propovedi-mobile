import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import * as IntentLauncher from 'expo-intent-launcher'
import { type ReactNode } from 'react'
import { Platform, StyleSheet, Text, TextInput } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { reportError } from 'shared/model/error-dialog'
import { showInfo } from 'shared/model/info-dialog'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { getEffectiveKeyboardLift } from 'shared/ui/layout'
import { DarkTheme, LightTheme } from 'shared/ui/theme'
import { dismissSearchField } from '../lib/dismissSearchField'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { playlistSearchFieldFocusedAtom, playlistSearchQueryAtom } from '../model'
import { PlaylistSearchPill } from './PlaylistSearchPill'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
  usePathname: () => '/listen/playlist',
}))

const mockFindNodeHandle = jest.fn<number, [unknown]>(() => 601)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

jest.mock('../lib/dismissSearchField', () => ({ dismissSearchField: jest.fn() }))

const mockCheckVoiceInputAvailable = jest.fn()
let mockVoiceUnavailable = false
let mockUseRealVoiceInput = false
const mockVoiceStartListening = jest.fn()

jest.mock('features/sermon-search/lib/voiceInputAvailability', () => {
  const actual = jest.requireActual('features/sermon-search/lib/voiceInputAvailability')

  return { ...actual, checkVoiceInputAvailable: () => mockCheckVoiceInputAvailable() }
})

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))
jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

jest.mock('expo-intent-launcher', () => ({
  ResultCode: { Success: 0 },
  startActivityAsync: jest.fn(),
}))

jest.mock('features/sermon-search', () => {
  const actual = jest.requireActual('features/sermon-search')

  return {
    ...actual,
    useVoiceInput: (options: { onTranscript: (text: string) => void }) => {
      if (mockUseRealVoiceInput) return actual.useVoiceInput(options)

      mockVoiceOnTranscript = options.onTranscript

      return {
        isListening: false,
        isUnavailable: mockVoiceUnavailable,
        startListening: mockVoiceStartListening,
        stopListening: jest.fn(),
      }
    },
  }
})

jest.mock('features/onboarding', () => {
  const actual = jest.requireActual('features/onboarding')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    ...actual,
    OnboardingTarget: ({ children, id }: { children?: ReactNode; id?: string }) => (
      <>
        {id === undefined ? null : <MockText>{`ONBOARDING_TARGET:${id}`}</MockText>}
        {children}
      </>
    ),
  }
})

const mockDismissSearchField = dismissSearchField as jest.MockedFunction<typeof dismissSearchField>

let mockVoiceOnTranscript: ((text: string) => void) | undefined

const mockUseTheme = jest.fn()

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: () => mockUseTheme() }
})

const mockGlassPill = jest.fn()

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View: MockView } = jest.requireActual('react-native')

  return {
    ...actual,
    GlassPill: (props: { children?: ReactNode; style?: unknown }) => {
      mockGlassPill(props)

      return <MockView style={props.style}>{props.children}</MockView>
    },
  }
})

const PLACEHOLDER = 'Поиск'
const SEARCH_LABEL = 'Поиск в плейлисте'
const CLEAR_LABEL = 'Очистить'
const MIC_LABEL = 'Голосовой ввод'
const VOICE_UNAVAILABLE_MESSAGE = 'Голосовой ввод недоступен на этом устройстве'
const SEARCH_ICON = 'search'

const mockedShowInfo = showInfo as jest.MockedFunction<typeof showInfo>
const mockedReportError = reportError as jest.MockedFunction<typeof reportError>
const mockedStartActivityAsync = IntentLauncher.startActivityAsync as jest.MockedFunction<
  typeof IntentLauncher.startActivityAsync
>

const mockIconProps = jest.fn()

// The RN jest preset installs focus/blur as shared prototype mocks, so a
// component-level `inputRef.current.focus()` is observable here.
const focusField = () =>
  (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus

// The feature barrel re-exports playback hooks; the native audio module cannot
// load outside a device.
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('@expo/vector-icons', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    Ionicons: (props: { color?: string; name: string }) => {
      mockIconProps(props)
      return <MockText>{props.name}</MockText>
    },
  }
})

describe('<PlaylistSearchPill>', () => {
  beforeEach(() => {
    playlistSearchFieldFocusedAtom(getSharedTestCtx(), false)
    mockIconProps.mockClear()
    mockDismissSearchField.mockClear()
    mockVoiceOnTranscript = undefined
    mockVoiceUnavailable = false
    mockUseRealVoiceInput = false
    mockVoiceStartListening.mockClear()
    mockCheckVoiceInputAvailable.mockReset()
    mockCheckVoiceInputAvailable.mockResolvedValue(true)
    mockedShowInfo.mockClear()
    mockedReportError.mockClear()
    mockedStartActivityAsync.mockClear()
    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
  })

  test('draws no pill focus ring on a touch device before keyboard navigation', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    try {
      const { getByPlaceholderText, queryByTestId } = await renderWithProviders(
        <PlaylistSearchPill isVisible />,
      )

      await act(async () => {
        fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
      })
      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('suppresses the browser focus outline on the web input while keeping the pill ring', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      const { getByPlaceholderText, queryByTestId } = await renderWithProviders(
        <PlaylistSearchPill isVisible />,
      )
      const field = getByPlaceholderText(PLACEHOLDER)

      expect(StyleSheet.flatten(field.props.style)).toMatchObject({ outlineStyle: 'none' })

      await act(async () => {
        fireEvent(field, 'focus')
      })
      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('draws no pill ring on pointer focus on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    try {
      const { getByPlaceholderText, queryByTestId } = await renderWithProviders(
        <PlaylistSearchPill isVisible />,
      )

      await act(async () => {
        fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
      })
      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('draws the focus ring around the pill while the input holds focus on Android', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      const { getByPlaceholderText, queryByTestId } = await renderWithProviders(
        <PlaylistSearchPill isVisible />,
      )

      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
      await act(async () => {
        fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
      })
      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()

      await act(async () => {
        fireEvent(getByPlaceholderText(PLACEHOLDER), 'blur')
      })
      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('registers the visible input as the page search focus target', async () => {
    const Probe = () => {
      const target = useFocusTarget('pageSearch')

      return (
        <Text testID='page-search-probe'>{target === undefined ? 'none' : String(target)}</Text>
      )
    }
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { rerender } = await renderWithProviders(
        <>
          <PlaylistSearchPill isVisible />
          <Probe />
        </>,
      )

      expect(screen.getByTestId('page-search-probe')).toHaveTextContent('601')

      await rerender(
        <>
          <PlaylistSearchPill isVisible={false} />
          <Probe />
        </>,
      )
      expect(screen.getByTestId('page-search-probe')).toHaveTextContent('none')
    } finally {
      restorePlatform.restore()
    }
  })

  test('renders the glass field with the magnifier and the «Поиск» placeholder', async () => {
    const { container, getByLabelText, getByPlaceholderText } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
    )

    expect(getByPlaceholderText(PLACEHOLDER)).toBeTruthy()
    expect(getByLabelText(SEARCH_LABEL)).toBeTruthy()
    expect(getByLabelText(MIC_LABEL)).toBeTruthy()
    expect(mockIconProps).toHaveBeenCalledWith(expect.objectContaining({ name: SEARCH_ICON }))

    const fields = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.height === SEARCH_PILL_HEIGHT,
    )
    expect(fields).toHaveLength(1)
  })

  test('uses the shared glass capsule and opts out of the page blur target', async () => {
    await renderWithProviders(<PlaylistSearchPill isVisible />)

    expect(mockGlassPill).toHaveBeenCalledWith(
      expect.objectContaining({ blurTarget: null, shape: 'capsule' }),
    )
  })

  test('keeps the hidden field and its mic out of the keyboard tab order', async () => {
    const { getByLabelText, getByPlaceholderText } = await renderWithProviders(
      <PlaylistSearchPill isVisible={false} />,
    )

    expect(getByPlaceholderText(PLACEHOLDER).props.tabIndex).toBe(-1)
    expect(getByLabelText(MIC_LABEL).props.tabIndex).toBe(-1)
  })

  test('keeps the hidden field and its mic out of native focus on Android', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { getByLabelText, getByPlaceholderText } = await renderWithProviders(
        <PlaylistSearchPill isVisible={false} />,
      )

      expect(getByPlaceholderText(PLACEHOLDER).props.focusable).toBe(false)
      expect(getByLabelText(MIC_LABEL).props.focusable).toBe(false)
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the hidden clear chip out of the keyboard tab order', async () => {
    const ctx = createCtx()

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'пётр')
    })
    const { getByLabelText } = await renderWithProviders(<PlaylistSearchPill isVisible={false} />, {
      ctx,
    })

    expect(getByLabelText(CLEAR_LABEL).props.tabIndex).toBe(-1)
  })

  test('leaves the visible field and its mic in the keyboard tab order', async () => {
    const { getByLabelText, getByPlaceholderText } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
    )

    expect(getByPlaceholderText(PLACEHOLDER).props.tabIndex).toBeUndefined()
    expect(getByLabelText(MIC_LABEL).props.tabIndex).toBeUndefined()
  })

  test('releases the field when the pill hides', async () => {
    const ctx = createCtx()
    const { getByPlaceholderText, rerender } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
      { ctx },
    )

    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
    })
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(true)
    mockDismissSearchField.mockClear()

    await act(async () => {
      rerender(<PlaylistSearchPill isVisible={false} />)
    })

    // Focus must never live inside the hidden pill: the hide transition drops
    // the native focus and the keyboard with it.
    expect(mockDismissSearchField).toHaveBeenCalled()
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(false)
  })

  test('stretches the glass over the animated host and clips its content', async () => {
    await renderWithProviders(<PlaylistSearchPill isVisible />)

    const [glassProps] = mockGlassPill.mock.calls.at(-1) ?? []
    expect(StyleSheet.flatten(glassProps?.style)).toMatchObject({
      height: '100%',
      overflow: 'hidden',
    })
  })

  test('typing writes the page-local query and the clear chip empties it', async () => {
    const ctx = createCtx()
    const { getByLabelText, getByPlaceholderText, queryByLabelText } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
      { ctx },
    )

    fireEvent.changeText(getByPlaceholderText(PLACEHOLDER), 'пётр')

    expect(ctx.get(playlistSearchQueryAtom)).toBe('пётр')
    await waitFor(() => expect(getByLabelText(CLEAR_LABEL)).toBeTruthy())
    expect(queryByLabelText(MIC_LABEL)).toBeNull()

    fireEvent.press(getByLabelText(CLEAR_LABEL))

    expect(ctx.get(playlistSearchQueryAtom)).toBe('')
    await waitFor(() => expect(getByLabelText(MIC_LABEL)).toBeTruthy())
  })

  test('keeps the bottom chrome under the keyboard while the field is focused', async () => {
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />)
    const field = getByPlaceholderText(PLACEHOLDER)

    await act(async () => {
      fireEvent(field, 'focus')
    })

    // The user is typing in the pill: the islands must stay parked under the
    // keyboard instead of riding above it.
    expect(getEffectiveKeyboardLift(240)).toBe(0)

    await act(async () => {
      fireEvent(field, 'blur')
    })

    expect(getEffectiveKeyboardLift(240)).toBe(-240)
  })

  test('releases the keyboard-lift suppression when the pill unmounts while focused', async () => {
    const { getByPlaceholderText, unmount } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
    )

    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
    })
    expect(getEffectiveKeyboardLift(240)).toBe(0)

    await unmount()

    expect(getEffectiveKeyboardLift(240)).toBe(-240)
  })

  test('dismisses the field when the scroll path clears the focus flag', async () => {
    const ctx = createCtx()
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />, {
      ctx,
    })
    const field = getByPlaceholderText(PLACEHOLDER)

    await act(async () => {
      fireEvent(field, 'focus')
    })
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(true)
    mockDismissSearchField.mockClear()

    // The scroll worklet flips the shared flag off; the page atom follows and
    // the field drops focus and the keyboard with it.
    await act(async () => {
      playlistSearchFieldFocusedAtom(ctx, false)
    })

    expect(mockDismissSearchField).toHaveBeenCalled()
  })

  test('a voice transcript fills the query and dismisses the field', async () => {
    const ctx = createCtx()
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />, {
      ctx,
    })

    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
    })
    mockDismissSearchField.mockClear()

    await act(async () => {
      mockVoiceOnTranscript?.('вера')
    })

    expect(ctx.get(playlistSearchQueryAtom)).toBe('вера')
    expect(ctx.get(playlistSearchFieldFocusedAtom)).toBe(false)
    expect(mockDismissSearchField).toHaveBeenCalled()
  })

  test('an unavailable mic stays reachable and explains itself instead of starting voice input', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      mockUseRealVoiceInput = true
      mockCheckVoiceInputAvailable.mockResolvedValue(false)
      const { getByLabelText } = await renderWithProviders(<PlaylistSearchPill isVisible />)
      await act(async () => {
        await Promise.resolve()
      })
      const mic = getByLabelText(MIC_LABEL)

      // Android maps accessibilityState.disabled to native setEnabled(false),
      // which would drop the mic out of the D-pad focus chain; the unavailable
      // state is conveyed by the muted glyph and the info dialog instead.
      expect(mic).not.toBeDisabled()

      await act(async () => {
        fireEvent.press(mic)
      })

      expect(mockedShowInfo).toHaveBeenCalledWith(VOICE_UNAVAILABLE_MESSAGE)
      expect(mockedStartActivityAsync).not.toHaveBeenCalled()
      expect(mockedReportError).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps an unavailable stub mic tappable so its explanation stays reachable', async () => {
    mockVoiceUnavailable = true
    const { getByLabelText } = await renderWithProviders(<PlaylistSearchPill isVisible />)
    const mic = getByLabelText(MIC_LABEL)

    expect(mic).toBeDisabled()

    await fireEvent.press(mic)

    expect(mockVoiceStartListening).toHaveBeenCalledTimes(1)
  })

  test('focusing a populated field selects all text and a selection change frees the caret', async () => {
    const ctx = createCtx()

    await act(async () => {
      playlistSearchQueryAtom(ctx, 'Пётр')
    })
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />, {
      ctx,
    })

    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
    })

    expect(getByPlaceholderText(PLACEHOLDER).props.selection).toEqual({ end: 4, start: 0 })

    // The input reports a caret move (the programmatic echo or a user tap): the
    // forced range is released so the platform caret owns the field again.
    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'selectionChange', {
        nativeEvent: { selection: { end: 2, start: 2 } },
      })
    })

    expect(getByPlaceholderText(PLACEHOLDER).props.selection).toBeUndefined()
  })

  test('field text and icons follow the glass lightness', async () => {
    mockUseTheme.mockReturnValue({ currentTheme: LightTheme, isLight: true })
    const light = await renderWithProviders(<PlaylistSearchPill isVisible />)

    expect(mockIconProps).toHaveBeenCalledWith(
      expect.objectContaining({ color: LightTheme.text, name: SEARCH_ICON }),
    )
    expect(StyleSheet.flatten(light.getByPlaceholderText(PLACEHOLDER).props.style)).toMatchObject({
      color: LightTheme.text,
    })

    mockIconProps.mockClear()
    mockUseTheme.mockReturnValue({ currentTheme: DarkTheme, isLight: false })
    const dark = await renderWithProviders(<PlaylistSearchPill isVisible />)

    expect(mockIconProps).toHaveBeenCalledWith(
      expect.objectContaining({ color: DarkTheme.text, name: SEARCH_ICON }),
    )
    expect(StyleSheet.flatten(dark.getByPlaceholderText(PLACEHOLDER).props.style)).toMatchObject({
      color: DarkTheme.text,
    })
  })
})

describe('<PlaylistSearchPill> caret on reveal', () => {
  test('takes the caret when the reveal requests it', async () => {
    const focus = focusField()
    const focusOnRevealRef = { current: true }
    const { rerender } = await renderWithProviders(
      <PlaylistSearchPill isVisible={false} focusOnRevealRef={focusOnRevealRef} />,
    )
    focus.mockClear()

    await act(async () => {
      rerender(<PlaylistSearchPill isVisible focusOnRevealRef={focusOnRevealRef} />)
    })

    expect(focus).toHaveBeenCalledTimes(1)
    // The request is one-shot: a later scroll reveal must not steal the caret.
    expect(focusOnRevealRef.current).toBe(false)
  })

  test('a scroll reveal never takes the caret', async () => {
    const focus = focusField()
    const { rerender } = await renderWithProviders(<PlaylistSearchPill isVisible={false} />)
    focus.mockClear()

    await act(async () => {
      rerender(<PlaylistSearchPill isVisible />)
    })

    expect(focus).not.toHaveBeenCalled()
  })
})

describe('<PlaylistSearchPill> initial TV focus', () => {
  let restorePlatform: (() => void) | undefined
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
  })

  afterEach(() => {
    restorePlatform?.()
    restorePlatform = undefined
    isTvSpy.mockRestore()
  })

  const enterTV = () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    isTvSpy.mockReturnValue(true)
  }

  test('claims the initial TV focus on the visible field', async () => {
    enterTV()
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />)

    expect(getByPlaceholderText(PLACEHOLDER).props.hasTVPreferredFocus).toBe(true)
  })

  test('spends the focus claim once the field is focused', async () => {
    enterTV()
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />)
    const field = getByPlaceholderText(PLACEHOLDER)

    await act(async () => {
      fireEvent(field, 'focus')
    })

    expect(getByPlaceholderText(PLACEHOLDER).props.hasTVPreferredFocus).not.toBe(true)
  })

  test('reports TV field focus for the page-top scroll', async () => {
    enterTV()
    const onSearchFocus = jest.fn()
    const { getByPlaceholderText } = await renderWithProviders(
      <PlaylistSearchPill isVisible onSearchFocus={onSearchFocus} />,
    )

    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
    })

    expect(onSearchFocus).toHaveBeenCalledTimes(1)
  })

  test('reports no page-top scroll on desktop web focus', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const onSearchFocus = jest.fn()
    const { getByPlaceholderText } = await renderWithProviders(
      <PlaylistSearchPill isVisible onSearchFocus={onSearchFocus} />,
    )

    await act(async () => {
      fireEvent(getByPlaceholderText(PLACEHOLDER), 'focus')
    })

    expect(onSearchFocus).not.toHaveBeenCalled()
  })

  test('does not claim focus on desktop web', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />)

    expect(getByPlaceholderText(PLACEHOLDER).props.hasTVPreferredFocus).not.toBe(true)
  })

  test('does not claim focus on a touch Android phone', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    const { getByPlaceholderText } = await renderWithProviders(<PlaylistSearchPill isVisible />)

    expect(getByPlaceholderText(PLACEHOLDER).props.hasTVPreferredFocus).not.toBe(true)
  })

  test('does not re-arm the focus claim when the field is hidden and shown again', async () => {
    enterTV()
    const { getByPlaceholderText, rerender } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
    )
    const field = getByPlaceholderText(PLACEHOLDER)
    await act(async () => {
      fireEvent(field, 'focus')
    })

    await act(async () => {
      rerender(<PlaylistSearchPill isVisible={false} />)
    })
    await act(async () => {
      rerender(<PlaylistSearchPill isVisible />)
    })

    expect(getByPlaceholderText(PLACEHOLDER).props.hasTVPreferredFocus).not.toBe(true)
  })

  test('registers the playlist search onboarding target only while the field is visible', async () => {
    const { getByText, queryByText, rerender } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
    )

    expect(getByText('ONBOARDING_TARGET:playlist.search-field')).toBeTruthy()

    await act(async () => {
      rerender(<PlaylistSearchPill isVisible={false} />)
    })
    expect(queryByText('ONBOARDING_TARGET:playlist.search-field')).toBeNull()
  })
})
