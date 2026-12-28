import { act, fireEvent, screen, within } from '@testing-library/react-native'
import { type ComponentRef, createRef, type ReactElement } from 'react'
import { Keyboard, Platform, StyleSheet, Text, type View } from 'react-native'
import { isSearchFieldFocusedAtom, searchQueryAtom } from 'features/sermon-search/@x/barMorph'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { createKeyDownEvent, installFakeDom } from 'shared/lib/testing'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { BlurTargetProvider, FOCUS_RING_TEST_ID, GLASS } from 'shared/ui'
import { registerBlurTarget, unregisterBlurTarget } from 'shared/ui/glass/blurTargets'
import { TAB_BAR_ISLAND_HEIGHT_EXPANDED, WIDE_TAB_ISLAND_HEIGHT } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { SCOPE_PILL_MIN_WIDTH, SearchPageField } from './SearchPageField'

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'
const CANCEL_LABEL = 'Закрыть поиск'
const dismissSpy = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})

const mockBack = jest.fn()
const mockNavigate = jest.fn()
const mockCreateDistinctValuesResponse = {
  artists: [],
  books: [],
  preachers: [],
}
const mockFindNodeHandle = jest.fn<number, [unknown]>(() => 501)
let mockPathname = '/listen'
let mockWindowWidth = 400
let mockWindowHeight = 800

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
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

const SLOT_ID = 'search-cancel-slot'
const COMPACT_CANCEL_SLOT_SPACE = INDENTS.low + TAB_BAR_ISLAND_HEIGHT_EXPANDED
const TRACK_PADDING = 3
const WIDE_SEGMENT_HEIGHT = WIDE_TAB_ISLAND_HEIGHT - 2 * TRACK_PADDING

const getField = () => {
  const row = screen.getByTestId('search-field-row')
  const wrapper = row.children[0]

  if (typeof wrapper === 'string') return undefined

  const field = wrapper.children[0]

  return typeof field === 'string' ? undefined : field
}

const getFieldMarginRight = () => StyleSheet.flatten(getField()?.props.style)?.marginRight

const settleSlot = async (rerender: (element: ReactElement) => Promise<unknown>) => {
  await act(async () => {
    advanceMorphFrames()
  })
  await rerender(<SearchPageField />)
}

describe('<SearchPageField>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = '/listen'
    mockWindowWidth = 400
    mockWindowHeight = 800
    searchQueryAtom(getSharedTestCtx(), '')
    isSearchFieldFocusedAtom(getSharedTestCtx(), false)
  })

  test('draws no field focus ring on a touch device before keyboard navigation', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    try {
      await renderField()
      const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      await act(async () => {
        fireEvent(input, 'focus')
      })
      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('draws the focus ring around the fed field while the input holds focus on Android', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      await renderField()
      const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
      await act(async () => {
        fireEvent(input, 'focus')
      })
      expect(screen.getByTestId(FOCUS_RING_TEST_ID)).toBeTruthy()

      await act(async () => {
        fireEvent(input, 'blur')
      })
      expect(screen.queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('registers the visible field as the page search target on the search route only', async () => {
    const Probe = () => {
      const target = useFocusTarget('pageSearch')

      return (
        <Text testID='page-search-probe'>{target === undefined ? 'none' : String(target)}</Text>
      )
    }
    const renderPair = () => (
      <>
        <SearchPageField />
        <Probe />
      </>
    )
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      mockPathname = '/search'
      const { rerender } = await renderWithProviders(renderPair(), { ctx: getSharedTestCtx() })
      expect(screen.getByTestId('page-search-probe')).toHaveTextContent('501')

      mockPathname = '/listen'
      await rerender(renderPair())
      expect(screen.getByTestId('page-search-probe')).toHaveTextContent('none')
    } finally {
      restorePlatform.restore()
    }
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

  test('keeps the search route on Escape when the search route is active', async () => {
    mockPathname = '/search'
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderField()

      await act(async () => {
        dom.dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      // Escape never mutates the query or navigates: it only blurs in place.
      expect(mockBack).not.toHaveBeenCalled()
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

  test('reports web focus to the suppression gate and clears it on blur', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const ctx = getSharedTestCtx()
    try {
      await renderWithProviders(<SearchPageField />, { ctx })
      const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      await act(async () => {
        fireEvent(input, 'focus')
      })
      // The search route reads the flag to keep the chrome under the keyboard.
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)

      await act(async () => {
        fireEvent(input, 'blur')
      })
      expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the native suppression gate untouched on focus', async () => {
    const ctx = getSharedTestCtx()
    await renderWithProviders(<SearchPageField />, { ctx })

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })

    // Native suppresses the lift for the whole search route.
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('sits on the page gutter so the field starts at the title x', async () => {
    await renderField()
    const row = screen.getByTestId(SLOT_ID, { includeHiddenElements: true }).parent

    expect(StyleSheet.flatten(row?.props.style)?.marginHorizontal).toBe(INDENTS.high)
  })

  test('sizes the wide scope pill to the Apple Music ratio with a tight field gap', async () => {
    await renderWithProviders(
      <SearchPageField
        scopeControls={{
          onChange: jest.fn(),
          value: 'listen',
        }}
      />,
    )

    const row = screen.getByTestId('search-field-row')
    const scopeRow = screen.getByTestId('pill-tabs-stretch-row')
    const pill = StyleSheet.flatten(scopeRow.parent?.props.style)

    expect(within(row).getByPlaceholderText(SEARCH_PLACEHOLDER)).toBeTruthy()
    expect(within(row).getByRole('button', { name: 'Слушать' })).toBeSelected()
    // Tighter field gap than the page gutter, the page gutter on the right, and
    // the Apple Music box ratio (~23% of the row) instead of hugging the labels.
    expect(pill).toMatchObject({
      marginLeft: INDENTS.medium,
      marginRight: INDENTS.high,
      minWidth: SCOPE_PILL_MIN_WIDTH,
      width: '23%',
    })
  })

  test('stretches the wide scope track to fill its pill box', async () => {
    await renderWithProviders(
      <SearchPageField
        scopeControls={{
          onChange: jest.fn(),
          value: 'listen',
        }}
      />,
    )

    const scopeRow = StyleSheet.flatten(screen.getByTestId('pill-tabs-stretch-row').props.style)
    const track = StyleSheet.flatten(screen.getByTestId('pill-tabs-track').props.style)
    const listen = StyleSheet.flatten(screen.getByRole('button', { name: 'Слушать' }).props.style)
    const read = StyleSheet.flatten(screen.getByRole('button', { name: 'Читать' }).props.style)

    // Inset 0 drops the row's breathing padding, so the track fills the pill box
    // and the two segments split it evenly instead of hugging their labels.
    expect(scopeRow.paddingHorizontal).toBe(0)
    expect(scopeRow.paddingTop).toBe(0)
    expect(scopeRow.paddingBottom).toBe(0)
    expect(track.flexGrow).toBe(1)
    expect(track.height).toBe(WIDE_TAB_ISLAND_HEIGHT)
    expect(listen.flex).toBe(1)
    expect(read.flex).toBe(1)
    // The pill is flush with the field: the segments fill the track minus its
    // glass padding, so no clipped or double-height glass.
    expect(listen.height).toBe(WIDE_SEGMENT_HEIGHT)
    expect(read.height).toBe(WIDE_SEGMENT_HEIGHT)
  })

  test('keeps the wide field at the same island height as the scope pill', async () => {
    await renderWithProviders(
      <SearchPageField
        scopeControls={{
          onChange: jest.fn(),
          value: 'listen',
        }}
      />,
    )

    const field = StyleSheet.flatten(getField()?.props.style)
    const track = StyleSheet.flatten(screen.getByTestId('pill-tabs-track').props.style)

    expect(track.height).toBe(WIDE_TAB_ISLAND_HEIGHT)
    expect(field.height).toBe(WIDE_TAB_ISLAND_HEIGHT)
    // The `flex` shorthand sets flexBasis 0, which wins over `height` on the
    // column main axis: Yoga and react-native-web both collapse the field to the
    // 48dp SearchBar row and leave the pill taller. Grow/shrink keep the fill
    // behaviour without overriding the explicit height.
    expect(field.flex).toBeUndefined()
    expect(field.flexGrow).toBe(1)
  })

  test('leaves the external cancel circle out of the wide search row', async () => {
    const scopeControls = { onChange: jest.fn(), value: 'listen' as const }
    const { rerender } = await renderWithProviders(
      <SearchPageField scopeControls={scopeControls} />,
    )

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })
    await act(async () => {
      advanceMorphFrames()
    })
    await rerender(<SearchPageField scopeControls={scopeControls} />)

    // Wide clears through the SearchBar's inline clear chip: the external circle
    // is compact-only, and the field reserves no space for it.
    expect(screen.queryByTestId(SLOT_ID, { includeHiddenElements: true })).toBeNull()
    expect(screen.queryByLabelText(CANCEL_LABEL, { includeHiddenElements: true })).toBeNull()
    expect(getFieldMarginRight()).toBe(0)
  })

  test('keeps the wide field free of the cancel reserve for a typed query', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const scopeControls = { onChange: jest.fn(), value: 'listen' as const }
    const { rerender } = await renderWithProviders(
      <SearchPageField scopeControls={scopeControls} />,
      { ctx },
    )

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })
    await act(async () => {
      advanceMorphFrames()
    })
    await rerender(<SearchPageField scopeControls={scopeControls} />)

    expect(screen.queryByTestId(SLOT_ID, { includeHiddenElements: true })).toBeNull()
    expect(getFieldMarginRight()).toBe(0)
  })

  test('uses the tab-bar island height for the field', async () => {
    await renderField()
    const field = getField()

    expect(StyleSheet.flatten(field?.props.style)?.height).toBe(TAB_BAR_ISLAND_HEIGHT_EXPANDED)
  })

  test('collapses the inactive cancel slot so the field keeps the scope pill margins', async () => {
    await renderField()
    const slot = screen.getByTestId(SLOT_ID, { includeHiddenElements: true })
    const button = screen.getByLabelText(CANCEL_LABEL, { includeHiddenElements: true })
    const row = slot.parent
    const field = getField()

    // The island-height slot reserve lives in the field's animated right margin,
    // which collapses to zero so the right edge matches the scope track's margin.
    expect(StyleSheet.flatten(row?.props.style)?.gap).toBeUndefined()
    expect(StyleSheet.flatten(field?.props.style)).toMatchObject({
      flexGrow: 1,
      marginRight: 0,
      zIndex: 1,
    })
    expect(slot).toHaveStyle({ opacity: 0 })
    expect(button).toBeDisabled()
  })

  test('shows the cancel circle for a focused field even while empty', async () => {
    const { rerender } = await renderField()

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })
    await settleSlot(rerender)

    expect(screen.getByTestId(SLOT_ID)).toHaveStyle({ opacity: 1 })
    expect(getFieldMarginRight()).toBe(COMPACT_CANCEL_SLOT_SPACE)
  })

  test('slides the field edge over the fading circle instead of snapping', async () => {
    const { rerender } = await renderField()
    const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

    expect(getFieldMarginRight()).toBe(0)

    await act(async () => {
      fireEvent(input, 'focus')
    })
    await act(async () => {
      advanceMorphFrames(1, 100)
    })
    await rerender(<SearchPageField />)

    const midMargin = getFieldMarginRight() ?? 0

    expect(midMargin).toBeGreaterThan(0)
    expect(midMargin).toBeLessThan(COMPACT_CANCEL_SLOT_SPACE)

    await settleSlot(rerender)
    expect(getFieldMarginRight()).toBe(COMPACT_CANCEL_SLOT_SPACE)

    await act(async () => {
      fireEvent(input, 'blur')
    })
    // The first blur render still reserves the slot: the collapse is animated.
    expect(getFieldMarginRight()).toBe(COMPACT_CANCEL_SLOT_SPACE)

    await settleSlot(rerender)
    expect(getFieldMarginRight()).toBe(0)
  })

  test('shows a pressable cancel circle for a submitted query while unfocused', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    await renderWithProviders(<SearchPageField />, { ctx })

    const button = screen.getByLabelText(CANCEL_LABEL)

    expect(screen.getByTestId(SLOT_ID)).toHaveStyle({ opacity: 1 })
    expect(getFieldMarginRight()).toBe(COMPACT_CANCEL_SLOT_SPACE)
    expect(button).not.toBeDisabled()
  })

  test('shows the cancel circle for a non-empty focused field', async () => {
    const ctx = getSharedTestCtx()
    searchQueryAtom(ctx, 'вера')
    const { rerender } = await renderWithProviders(<SearchPageField />, { ctx })

    await act(async () => {
      fireEvent(screen.getByPlaceholderText(SEARCH_PLACEHOLDER), 'focus')
    })
    await settleSlot(rerender)

    expect(screen.getByTestId(SLOT_ID)).toHaveStyle({ opacity: 1 })
  })

  test('page glass never blurs the page it is rendered inside on Android', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
    Object.defineProperty(Platform, 'Version', { configurable: true, value: 35 })
    const pageTarget = createRef<ComponentRef<typeof View>>()

    try {
      await act(async () => {
        registerBlurTarget(mockPathname, pageTarget)
      })
      // The page publishes its own target (BlurBackdrop): glass rendered inside
      // that target must not ask for a native blur, or HWUI recurses through the
      // self-referencing render tree and the app dies with a stack overflow.
      await renderWithProviders(<SearchPageField />, { AdditionalWrapper: BlurTargetProvider })

      const blurs =
        screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []

      expect(blurs.length).toBeGreaterThan(0)
      for (const blur of blurs) {
        expect(blur.props.blurTarget).toBeUndefined()
        expect(blur.props.blurMethod).toBe('none')
      }
    } finally {
      await act(async () => {
        unregisterBlurTarget(mockPathname, pageTarget)
      })
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' })
      Object.defineProperty(Platform, 'Version', { configurable: true, value: undefined })
    }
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

describe('<SearchPageField> D-pad field entry routes', () => {
  const MIC_LABEL = 'Голосовой ввод'
  const CLEAR_LABEL = 'Очистить'
  const FIELD_TAG = 501

  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname = '/listen'
    mockWindowWidth = 400
    mockWindowHeight = 800
    searchQueryAtom(getSharedTestCtx(), '')
    isSearchFieldFocusedAtom(getSharedTestCtx(), false)
  })

  test('routes Left from the mic and clear chip onto the field node', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await renderField()
      const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      expect(screen.getByLabelText(MIC_LABEL).props.nextFocusLeft).toBe(FIELD_TAG)

      await act(async () => {
        fireEvent.changeText(input, 'вера')
      })

      expect(screen.getByLabelText(CLEAR_LABEL).props.nextFocusLeft).toBe(FIELD_TAG)
    } finally {
      restorePlatform.restore()
    }
  })

  test('routes Left from the compact cancel circle onto the field node', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await renderField()
      const input = screen.getByPlaceholderText(SEARCH_PLACEHOLDER)

      await act(async () => {
        fireEvent(input, 'focus')
      })
      await act(async () => {
        fireEvent.changeText(input, 'вера')
      })
      await act(async () => {
        advanceMorphFrames()
      })

      const cancel = screen.getByLabelText(CANCEL_LABEL, { includeHiddenElements: true })
      expect(cancel.props.nextFocusLeft).toBe(FIELD_TAG)
    } finally {
      restorePlatform.restore()
    }
  })

  test('routes Left from the inline scope tabs onto the field node', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await renderWithProviders(
        <SearchPageField scopeControls={{ onChange: jest.fn(), value: 'listen' }} />,
      )

      expect(screen.getByRole('button', { name: 'Слушать' }).props.nextFocusLeft).toBe(FIELD_TAG)
      expect(screen.getByRole('button', { name: 'Читать' }).props.nextFocusLeft).toBe(FIELD_TAG)
    } finally {
      restorePlatform.restore()
    }
  })

  test('leaves the explicit Left routes unset off Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    await renderField()

    expect(screen.getByLabelText(MIC_LABEL).props.nextFocusLeft).toBeUndefined()
  })
})
