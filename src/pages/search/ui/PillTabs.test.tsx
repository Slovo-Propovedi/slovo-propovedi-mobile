import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ComponentRef, createRef, useEffect } from 'react'
import { Platform, StyleSheet, type View, type ViewInstance } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { useFocusTargetNode, useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { createKeyDownEvent } from 'shared/lib/testing'
import { renderWithProviders } from 'shared/mocks'
import { BlurTargetProvider, getGlassFill, GLASS } from 'shared/ui'
import { registerBlurTarget, unregisterBlurTarget } from 'shared/ui/glass/blurTargets'
import {
  DarkTheme,
  FONT_SIZES,
  INDENTS,
  LightTheme,
  RADIUSES,
  useTheme,
  withAlpha,
} from 'shared/ui/theme'
import { PillTabs } from './PillTabs'

jest.mock('expo-router', () => ({ useIsFocused: () => true, usePathname: () => '/search' }))

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: jest.fn() }
})

const mockUseTheme = jest.mocked(useTheme)
const DARK_CONTEXT = { currentTheme: DarkTheme, isLight: false, themeMode: 'dark' } as const
const LIGHT_CONTEXT = { currentTheme: LightTheme, isLight: true, themeMode: 'light' } as const

const ITEMS = [
  { key: 'sermons', label: 'Проповеди' },
  { key: 'playlists', label: 'Плейлисты' },
  { key: 'preachers', label: 'Проповедники' },
]

const SCOPE_ITEMS = [
  { key: 'listen', label: 'Слушать' },
  { disabled: true, key: 'read', label: 'Читать' },
]

const TRACK_ID = 'pill-tabs-track'
const SCROLL_ID = 'pill-tabs-scroll'
const STRETCH_ROW_ID = 'pill-tabs-stretch-row'
const TRACK_HEIGHT = 40
const SEGMENT_HEIGHT = 34
const TRACK_PADDING = 3
const OVERRIDE_TRACK_HEIGHT = 60
const OVERRIDE_SEGMENT_HEIGHT = OVERRIDE_TRACK_HEIGHT - 2 * TRACK_PADDING
// The row itself only keeps a small shape-breathing gap under the pill.
const SMALL_GAP = INDENTS.low
// Theme-aware selection: subtle gray on the glass track, clearly lighter in the
// dark theme. The theme is mocked so both branches are deterministic.
const SELECTED_FILL = () => withAlpha(DarkTheme.text, 0.18)

const ORIGINAL_PLATFORM = Platform.OS

const trackStyle = () => StyleSheet.flatten(screen.getByTestId(TRACK_ID).props.style)

const segmentStyle = (label: string) =>
  StyleSheet.flatten(screen.getByRole('button', { name: label }).props.style)

const findNodes = (predicate: (instance: TestInstance) => boolean) =>
  screen.root?.queryAll(predicate) ?? []

// The glass fill layer is absolutely positioned and belongs to the track alone:
// the segment cells paint no background of their own.
const findGlassFill = (isLight: boolean) =>
  findNodes(instance => {
    const flat = StyleSheet.flatten(instance.props.style)

    return flat?.position === 'absolute' && flat?.backgroundColor === getGlassFill(isLight)
  })

describe('<PillTabs>', () => {
  beforeEach(() => {
    mockUseTheme.mockReturnValue(DARK_CONTEXT)
  })

  test('renders every pill label', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />)

    for (const item of ITEMS) expect(screen.getByText(item.label)).toBeTruthy()

    expect(screen.getByText(ITEMS[0].label)).toHaveStyle({ fontSize: FONT_SIZES.base })
  })

  test.each(['scope', 'results'] as const)(
    'caps the %s label font scale so the fixed pill height keeps the text inside',
    async variant => {
      await renderWithProviders(
        <PillTabs items={ITEMS} value='sermons' variant={variant} onChange={jest.fn()} />,
      )

      expect(screen.getByText(ITEMS[0].label).props.maxFontSizeMultiplier).toBe(1.2)
    },
  )

  test('renders the segments inside one pill-shaped glass track', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />)

    expect(screen.getByTestId(TRACK_ID)).toHaveStyle({
      borderRadius: RADIUSES.round,
      flexDirection: 'row',
      height: TRACK_HEIGHT,
    })
    // Depth comes from the glass surface, not a themed slab or a shadow stack.
    expect(trackStyle().backgroundColor).toBeUndefined()
    expect(trackStyle().boxShadow).toBeUndefined()
    expect(trackStyle().elevation).toBeUndefined()
    expect(findGlassFill(false)).toHaveLength(1)
  })

  test('web: renders the same glass surface through the backdrop-filter path', async () => {
    Platform.OS = 'web'

    try {
      await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />)

      const glassSheets = findNodes(
        instance => StyleSheet.flatten(instance.props.style)?.backdropFilter !== undefined,
      )

      expect(glassSheets).toHaveLength(1)
      expect(trackStyle().boxShadow).toBeUndefined()
    } finally {
      Platform.OS = ORIGINAL_PLATFORM
    }
  })

  test('scope glass never blurs the page track it is rendered inside on Android', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
    Object.defineProperty(Platform, 'Version', { configurable: true, value: 35 })
    const pageTarget = createRef<ComponentRef<typeof View>>()

    try {
      await act(async () => {
        registerBlurTarget('/search', pageTarget)
      })
      await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />, {
        AdditionalWrapper: BlurTargetProvider,
      })

      const blurs = findNodes(instance => instance.props.intensity === GLASS.blur.intensity)

      expect(blurs.length).toBeGreaterThan(0)
      for (const blur of blurs) {
        expect(blur.props.blurTarget).toBeUndefined()
        expect(blur.props.blurMethod).toBe('none')
      }
    } finally {
      await act(async () => {
        unregisterBlurTarget('/search', pageTarget)
      })
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' })
      Object.defineProperty(Platform, 'Version', { configurable: true, value: undefined })
    }
  })

  test('marks only the active pill as selected (radio semantics)', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='playlists' onChange={jest.fn()} />)

    expect(screen.getByRole('button', { name: 'Плейлисты' })).toBeSelected()
    expect(screen.getByRole('button', { name: 'Проповеди' })).not.toBeSelected()
    expect(screen.getByRole('button', { name: 'Проповедники' })).not.toBeSelected()
  })

  test('uses a subtle gray selection on a light glass track', async () => {
    mockUseTheme.mockReturnValue(LIGHT_CONTEXT)
    await renderWithProviders(<PillTabs items={ITEMS} value='playlists' onChange={jest.fn()} />)

    expect(findGlassFill(true)).toHaveLength(1)
    expect(segmentStyle('Плейлисты').backgroundColor).toBe(withAlpha(LightTheme.text, 0.1))
    // The inactive segment paints nothing: the glass track shows through it.
    expect(segmentStyle('Проповеди').backgroundColor).toBeUndefined()
  })

  test('strengthens the scope selection fill on the dark glass track', async () => {
    mockUseTheme.mockReturnValue(DARK_CONTEXT)
    await renderWithProviders(<PillTabs items={ITEMS} value='playlists' onChange={jest.fn()} />)

    expect(findGlassFill(false)).toHaveLength(1)
    expect(segmentStyle('Плейлисты').backgroundColor).toBe(SELECTED_FILL())
  })

  test('highlights the selected segment with a flat gray pill', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='playlists' onChange={jest.fn()} />)

    const selected = segmentStyle('Плейлисты')

    expect(selected.backgroundColor).toBe(SELECTED_FILL())
    expect(selected.borderRadius).toBe(RADIUSES.round)
    expect(selected.boxShadow).toBeUndefined()
    expect(selected.elevation).toBeUndefined()
    expect(screen.getByText('Плейлисты')).toHaveStyle({ fontWeight: '600' })
  })

  test('leaves unselected scope segments fully transparent', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />)

    const unselected = segmentStyle('Плейлисты')

    // No fill at all — not even a near-invisible alpha. Android still routes
    // full-area taps because Pressable keeps the cell as collapsable={false}.
    expect(unselected.backgroundColor).toBeUndefined()
    expect(unselected.borderWidth).toBeUndefined()
    expect(unselected.boxShadow).toBeUndefined()
    expect(unselected.elevation).toBeUndefined()
  })

  test('keeps only a small gap in the scroll row so the glass edge can breathe', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />)

    const scroll = screen.getByTestId(SCROLL_ID)
    const content = StyleSheet.flatten(scroll.props.contentContainerStyle)
    const viewport = StyleSheet.flatten(scroll.props.style)

    expect(content.paddingBottom).toBe(SMALL_GAP)
    expect(content.overflow).not.toBe('hidden')
    // Negative margins would shift content under the glass edge.
    expect(viewport.marginBottom).toBeUndefined()
    expect(viewport.marginHorizontal).toBeUndefined()
    expect(viewport.overflow).not.toBe('hidden')
    expect(scroll.props.tabIndex).toBeUndefined()
    expect(viewport.outlineStyle).toBeUndefined()
  })

  test('pads the scrolling scope row to the page gutter', async () => {
    await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />)

    const content = StyleSheet.flatten(screen.getByTestId(SCROLL_ID).props.contentContainerStyle)

    expect(content.paddingHorizontal).toBe(INDENTS.high)
  })

  test('pads the stretched scope row to the page gutter', async () => {
    await renderWithProviders(
      <PillTabs stretch value='listen' items={SCOPE_ITEMS} onChange={jest.fn()} />,
    )

    const row = StyleSheet.flatten(screen.getByTestId(STRETCH_ROW_ID).props.style)

    expect(row.paddingHorizontal).toBe(INDENTS.high)
  })

  test('keeps every horizontal scroll host out of the web tab order and free of a UA outline', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(
        <>
          <PillTabs items={ITEMS} value='sermons' onChange={jest.fn()} />
          <PillTabs items={ITEMS} value='sermons' variant='results' onChange={jest.fn()} />
        </>,
      )
      const scrolls = screen.getAllByTestId(SCROLL_ID)
      expect(scrolls).toHaveLength(2)
      for (const scroll of scrolls) {
        expect(scroll.props.tabIndex).toBe(-1)
        expect(StyleSheet.flatten(scroll.props.style)).toMatchObject({ outlineStyle: 'none' })
      }
    } finally {
      restorePlatform.restore()
    }
  })

  test('pads the results row to the page gutter', async () => {
    await renderWithProviders(
      <PillTabs items={ITEMS} variant='results' value='playlists' onChange={jest.fn()} />,
    )

    const row = StyleSheet.flatten(screen.getByTestId(SCROLL_ID).props.contentContainerStyle)

    expect(row.paddingHorizontal).toBe(INDENTS.high)
  })

  test('drops the scope row page gutter for an explicit zero inset', async () => {
    await renderWithProviders(
      <PillTabs items={ITEMS} value='sermons' horizontalInset={0} onChange={jest.fn()} />,
    )

    const content = StyleSheet.flatten(screen.getByTestId(SCROLL_ID).props.contentContainerStyle)

    expect(content.paddingHorizontal).toBe(0)
  })

  test('drops the stretched scope row page gutter for an explicit zero inset', async () => {
    await renderWithProviders(
      <PillTabs
        stretch
        value='listen'
        horizontalInset={0}
        items={SCOPE_ITEMS}
        onChange={jest.fn()}
      />,
    )

    const row = StyleSheet.flatten(screen.getByTestId(STRETCH_ROW_ID).props.style)

    expect(row.paddingHorizontal).toBe(0)
  })

  test('pads the results row to an explicit tablet inset', async () => {
    await renderWithProviders(
      <PillTabs
        items={ITEMS}
        variant='results'
        value='playlists'
        horizontalInset={36}
        onChange={jest.fn()}
      />,
    )

    const row = StyleSheet.flatten(screen.getByTestId(SCROLL_ID).props.contentContainerStyle)

    expect(row.paddingHorizontal).toBe(36)
  })

  test('keeps only a small gap below the full-width track', async () => {
    await renderWithProviders(
      <PillTabs stretch value='listen' items={SCOPE_ITEMS} onChange={jest.fn()} />,
    )

    const row = StyleSheet.flatten(screen.getByTestId(STRETCH_ROW_ID).props.style)

    expect(row.paddingBottom).toBe(SMALL_GAP)
    expect(row.marginBottom).toBeUndefined()
    expect(row.marginHorizontal).toBeUndefined()
    expect(row.overflow).not.toBe('hidden')
    expect(trackStyle().overflow).not.toBe('hidden')
  })

  test('results variant is a trackless row of standalone items', async () => {
    await renderWithProviders(
      <PillTabs items={ITEMS} variant='results' value='playlists' onChange={jest.fn()} />,
    )

    expect(screen.queryByTestId(TRACK_ID)).toBeNull()

    const row = StyleSheet.flatten(screen.getByTestId(SCROLL_ID).props.contentContainerStyle)
    expect(row.backgroundColor).toBeUndefined()
    expect(row.borderRadius).toBeUndefined()
    // No shadow means no reserved shadow room either.
    expect(row.paddingBottom).toBeUndefined()

    expect(segmentStyle('Плейлисты')).toMatchObject({
      backgroundColor: DarkTheme.primary,
      borderRadius: RADIUSES.round,
    })
    expect(screen.getByText('Плейлисты')).toHaveStyle({
      color: DarkTheme.onPrimary,
      fontWeight: '400',
    })

    // Unselected items are plain but bold labels: no border, no shadow — they
    // paint the page background so the drawable keeps their whole pill hit-testable.
    const unselected = segmentStyle('Проповеди')
    expect(unselected.backgroundColor).toBe(DarkTheme.background)
    expect(unselected.borderWidth).toBeUndefined()
    expect(unselected.boxShadow).toBeUndefined()
    expect(unselected.elevation).toBeUndefined()
    expect(unselected.margin).toBeUndefined()
    expect(screen.getByText('Проповеди')).toHaveStyle({ fontWeight: '700' })

    // Results labels are a step larger than the scope track labels.
    expect(screen.getByText('Проповеди')).toHaveStyle({ fontSize: FONT_SIZES.md })
  })

  test('results pills are their own tap target (button bounds = pill bounds)', async () => {
    await renderWithProviders(
      <PillTabs items={ITEMS} variant='results' value='playlists' onChange={jest.fn()} />,
    )

    // The PressableButton carries the pill's own box (height + horizontal
    // padding) — there is no inner wrapper shrinking the hit area, so taps on
    // the pill's padding register too.
    const selected = segmentStyle('Плейлисты')
    expect(selected).toMatchObject({ height: 36, paddingHorizontal: INDENTS.medium })
    expect(selected.margin).toBeUndefined()
    expect(selected.width).toBeUndefined()
    expect(selected.flex).toBeUndefined()

    const unselected = segmentStyle('Проповеди')
    expect(unselected).toMatchObject({ height: 36, paddingHorizontal: INDENTS.low })
    expect(unselected.margin).toBeUndefined()
    expect(unselected.width).toBeUndefined()
    expect(unselected.flex).toBeUndefined()
  })

  test('makes the whole highlighted half of the track the tap target', async () => {
    await renderWithProviders(
      <PillTabs stretch value='listen' items={SCOPE_ITEMS} onChange={jest.fn()} />,
    )

    for (const label of ['Слушать', 'Читать']) {
      const segment = segmentStyle(label)

      // The button IS the highlight: the Pressable node itself carries a
      // definite numeric height (track inner height) and fills half the track
      // width with flex, so empty parts of the cell respond to taps.
      expect(segment.flex).toBe(1)
      expect(segment.height).toBe(SEGMENT_HEIGHT)
      expect(segment.alignSelf).toBeUndefined()
      expect(segment.margin).toBeUndefined()
    }
  })

  test('stretches the track and splits it equally between the scope segments', async () => {
    await renderWithProviders(
      <PillTabs stretch value='listen' items={SCOPE_ITEMS} onChange={jest.fn()} />,
    )

    expect(trackStyle().flexGrow).toBe(1)
    expect(segmentStyle('Слушать').flex).toBe(1)
    expect(segmentStyle('Читать').flex).toBe(1)
  })

  test('sizes the scope track and segments to an explicit track height', async () => {
    await renderWithProviders(
      <PillTabs
        stretch
        value='listen'
        items={SCOPE_ITEMS}
        onChange={jest.fn()}
        trackHeight={OVERRIDE_TRACK_HEIGHT}
      />,
    )

    expect(trackStyle().height).toBe(OVERRIDE_TRACK_HEIGHT)
    for (const label of ['Слушать', 'Читать'])
      // The segment fills the track minus the glass padding on both edges.
      expect(segmentStyle(label).height).toBe(OVERRIDE_SEGMENT_HEIGHT)
  })

  test('reports the pressed pill key', async () => {
    const onChange = jest.fn()
    await renderWithProviders(<PillTabs items={ITEMS} value='sermons' onChange={onChange} />)

    await fireEvent.press(screen.getByRole('button', { name: 'Плейлисты' }))

    expect(onChange).toHaveBeenCalledWith('playlists')
  })

  test('routes a disabled pill press to onDisabledPress instead of onChange', async () => {
    const onChange = jest.fn()
    const onDisabledPress = jest.fn()
    await renderWithProviders(
      <PillTabs
        value='listen'
        onChange={onChange}
        items={SCOPE_ITEMS}
        onDisabledPress={onDisabledPress}
      />,
    )

    const readPill = screen.getByRole('button', { name: 'Читать' })
    // NOT accessibilityState.disabled: RN maps it to native setEnabled(false),
    // and Android then treats the view as BOX_NONE in pointer hit-testing
    // (TouchTargetHelper), so only the label stays reachable. Disabled semantics
    // come from the muted label + the info dialog instead.
    expect(readPill).not.toBeDisabled()
    expect(screen.getByText('Читать')).toHaveStyle({ color: DarkTheme.textMuted })

    await fireEvent.press(readPill)

    expect(onDisabledPress).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
  })

  test('results categories move Down into the list and Up to the search field on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const pageListNode = { focus: jest.fn() }
    const pageSearchNode = { focus: jest.fn() }
    const ChainProbe = () => {
      const registerPageList = useFocusTargetRegistration('pageList')
      const registerPageSearch = useFocusTargetRegistration('pageSearch')
      useEffect(() => {
        registerPageList(pageListNode as unknown as ViewInstance)
        registerPageSearch(pageSearchNode as unknown as ViewInstance)
      }, [registerPageList, registerPageSearch])

      return null
    }
    try {
      await renderWithProviders(
        <>
          <ChainProbe />
          <PillTabs items={ITEMS} value='sermons' variant='results' onChange={jest.fn()} />
        </>,
      )
      const category = screen.getByRole('button', { name: 'Проповеди' })

      const down = createKeyDownEvent('ArrowDown')
      await fireEvent(category, 'keyDown', down)
      expect(pageListNode.focus).toHaveBeenCalledTimes(1)
      expect(down.preventDefault).toHaveBeenCalledTimes(1)

      const up = createKeyDownEvent('ArrowUp')
      await fireEvent(category, 'keyDown', up)
      expect(pageSearchNode.focus).toHaveBeenCalledTimes(1)
      expect(up.preventDefault).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
    }
  })

  test('hidden results categories leave the tab order and the pageTabs chain', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const pageListNode = { focus: jest.fn() }
    let pageTabsNode: null | ViewInstance = null
    const ChainProbe = () => {
      const registerPageList = useFocusTargetRegistration('pageList')
      const registerPageSearch = useFocusTargetRegistration('pageSearch')
      const pageTabs = useFocusTargetNode('pageTabs')
      useEffect(() => {
        pageTabsNode = pageTabs
      }, [pageTabs])
      useEffect(() => {
        registerPageList(pageListNode as unknown as ViewInstance)
        registerPageSearch(pageListNode as unknown as ViewInstance)
      }, [registerPageList, registerPageSearch])

      return null
    }
    try {
      await renderWithProviders(
        <>
          <ChainProbe />
          <PillTabs
            items={ITEMS}
            value='sermons'
            variant='results'
            onChange={jest.fn()}
            tabStopsActive={false}
            registerFocusTarget={false}
          />
        </>,
      )

      for (const label of ['Проповеди', 'Плейлисты', 'Проповедники'])
        expect(screen.getByRole('button', { name: label }).props.tabIndex).toBe(-1)
      expect(pageTabsNode).toBeNull()

      const category = screen.getByRole('button', { name: 'Проповеди' })
      const down = createKeyDownEvent('ArrowDown')
      await fireEvent(category, 'keyDown', down)
      expect(pageListNode.focus).not.toHaveBeenCalled()
      expect(down.preventDefault).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
    }
  })
})
