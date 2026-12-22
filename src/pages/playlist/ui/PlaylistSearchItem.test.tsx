import { act } from '@testing-library/react-native'
import { Platform, StyleSheet, TextInput } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { createKeyDownEvent, installFakeDom, installFakePointerMedia } from 'shared/lib/testing'
import { renderWithProviders } from 'shared/mocks'
import { SLIDER_REST_INSET } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchItem } from './PlaylistSearchItem'

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const OPEN_SEARCH_LABEL = 'Открыть поиск'
const shared = (value: number) => ({ value }) as unknown as SharedValue<number>
// Fractions the device actually reports for a MIUI status bar + native header.
const HEADER_HEIGHT = 90.1818
const TOP_GAP = INDENTS.low
const FULL_HEIGHT = HEADER_HEIGHT + TOP_GAP + SEARCH_PILL_HEIGHT

const focusField = () =>
  (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus

const renderItem = (
  overrides: {
    isPinned?: boolean
    isSearchAvailable?: boolean
    isVisible?: boolean
    onCloseSearch?: () => void
    onOpenSearch?: () => void
    revealHeight?: number
    scrollY?: number
  } = {},
) =>
  renderWithProviders(
    <PlaylistSearchItem
      headerHeight={HEADER_HEIGHT}
      isPinned={overrides.isPinned ?? false}
      isVisible={overrides.isVisible ?? false}
      scrollY={shared(overrides.scrollY ?? 0)}
      onOpenSearch={overrides.onOpenSearch ?? jest.fn()}
      revealHeight={shared(overrides.revealHeight ?? 0)}
      onCloseSearch={overrides.onCloseSearch ?? jest.fn()}
      isSearchAvailable={overrides.isSearchAvailable ?? true}
    />,
  )

const findHost = (container: Awaited<ReturnType<typeof renderItem>>['container']) => {
  const hosts = container.queryAll(
    node =>
      StyleSheet.flatten(node.props.style)?.zIndex === 2 && node.props.pointerEvents !== undefined,
  )
  if (hosts.length !== 1) throw new Error(`expected one pill host, got ${hosts.length}`)

  return hosts[0]
}

const findClip = (container: Awaited<ReturnType<typeof renderItem>>['container']) => {
  const clips = container.queryAll(node => {
    const style = StyleSheet.flatten(node.props.style)

    return (
      style?.position === 'absolute' &&
      style?.overflow === 'hidden' &&
      style?.top === HEADER_HEIGHT + TOP_GAP
    )
  })
  if (clips.length !== 1) throw new Error(`expected one pill clip, got ${clips.length}`)

  return clips[0]
}

const getHostStyle = async (overrides: Parameters<typeof renderItem>[0]) => {
  const { container } = await renderItem(overrides)

  return StyleSheet.flatten(findHost(container).props.style)
}

const getClipStyle = async (overrides: Parameters<typeof renderItem>[0]) => {
  const { container } = await renderItem(overrides)

  return StyleSheet.flatten(findClip(container).props.style)
}

describe('<PlaylistSearchItem>', () => {
  test('collapsed and retracted at rest: zero net footprint, no touches', async () => {
    const { container } = await renderItem()

    const host = findHost(container)
    expect(host.props.pointerEvents).toBe('none')
    const style = StyleSheet.flatten(host.props.style)
    expect(style.height + style.marginBottom).toBe(0)

    const clip = findClip(container)
    expect(clip.props['aria-hidden']).toBe(true)
    expect(clip.props.pointerEvents).toBe('none')
  })

  test('renders the growing pill at the animated reveal height, still visual-only', async () => {
    const clip = await getClipStyle({ revealHeight: SEARCH_PILL_HEIGHT / 2 })

    expect(clip.height).toBe(SEARCH_PILL_HEIGHT / 2)
    const host = await getHostStyle({ revealHeight: SEARCH_PILL_HEIGHT / 2 })
    expect(host.height + host.marginBottom).toBe(0)
  })

  test('the pill shape fills the animated height instead of staying full-size', async () => {
    const { container } = await renderItem({ revealHeight: SEARCH_PILL_HEIGHT / 2 })

    const shapes = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.height === '100%',
    )
    expect(shapes).toHaveLength(1)
  })

  test('revealed host lets taps through its empty band, the field stays tappable', async () => {
    const { container } = await renderItem({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    const host = findHost(container)
    expect(host.props.pointerEvents).toBe('box-none')

    const clip = findClip(container)
    expect(clip.props['aria-hidden']).toBe(false)
    expect(clip.props.pointerEvents).toBe('auto')
  })

  test('revealed host always reserves the full header-gap-pill height', async () => {
    const style = await getHostStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(style.height).toBe(FULL_HEIGHT)
  })

  test('the pill contributes no flow height: the cover never shifts', async () => {
    // The host keeps its full height but compensates it with an equal negative
    // bottom margin, so the hero starts on the same line in every reveal state.
    for (const revealHeight of [0, SEARCH_PILL_HEIGHT / 2, SEARCH_PILL_HEIGHT]) {
      const hidden = await getHostStyle({ revealHeight })
      const revealed = await getHostStyle({ isVisible: true, revealHeight })

      expect(hidden.height + (hidden.marginBottom ?? 0)).toBe(0)
      expect(revealed.height + revealed.marginBottom).toBe(0)
    }
  })

  test('the revealed pill paints above the cover', async () => {
    const style = await getHostStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(style.zIndex).toBe(2)
  })

  test('the pill grows down from its final anchor below the islands', async () => {
    const partial = await getClipStyle({ revealHeight: SEARCH_PILL_HEIGHT / 2 })
    const full = await getClipStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(partial.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(full.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(full.height).toBe(SEARCH_PILL_HEIGHT)
  })

  test('spans the content gutters', async () => {
    const style = await getHostStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(style.marginHorizontal).toBe(SLIDER_REST_INSET)
  })

  test('pins by compensating the list scroll offset while the query is active', async () => {
    const pinned = await getHostStyle({ isPinned: true, isVisible: true, scrollY: 120 })
    const unpinned = await getHostStyle({ isPinned: false, isVisible: true, scrollY: 120 })

    expect(pinned.transform).toEqual([{ translateY: 120 }])
    expect(unpinned.transform).toEqual([{ translateY: 0 }])
  })

  test('stays at rest when the scroll mirror is unresolved', async () => {
    const style = await getHostStyle({
      isPinned: true,
      isVisible: true,
      scrollY: Number.NaN,
    })

    expect(style.transform).toEqual([{ translateY: 0 }])
  })

  test('collapses the clip when the reveal height is unresolved', async () => {
    const clip = await getClipStyle({ revealHeight: Number.NaN })

    expect(clip.height).toBe(0)
  })
})

describe('<PlaylistSearchItem> open-search button', () => {
  test('sits in the pill slot of the collapsed header and stays in the tab order', async () => {
    const { getByLabelText } = await renderItem()

    const button = getByLabelText(OPEN_SEARCH_LABEL)
    expect(button.props.tabIndex).toBeUndefined()
    expect(button.props.focusable).toBe(true)
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({
      height: SEARCH_PILL_HEIGHT,
      left: 0,
      position: 'absolute',
      right: 0,
      top: HEADER_HEIGHT + TOP_GAP,
    })
  })

  test('yields the tab stop to the field once the pill is revealed', async () => {
    const { getByLabelText } = await renderItem({
      isVisible: true,
      revealHeight: SEARCH_PILL_HEIGHT,
    })

    const button = getByLabelText(OPEN_SEARCH_LABEL)
    expect(button.props.tabIndex).toBe(-1)
    expect(button.props.focusable).toBe(false)
  })

  test('is omitted when the playlist has nothing to search', async () => {
    const { queryByLabelText } = await renderItem({ isSearchAvailable: false })

    expect(queryByLabelText(OPEN_SEARCH_LABEL)).toBeNull()
  })

  test('a scroll reveal never grabs the caret', async () => {
    const focus = focusField()
    const { rerender } = await renderItem()
    focus.mockClear()

    await act(async () => {
      rerender(
        <PlaylistSearchItem
          isVisible
          isPinned={false}
          isSearchAvailable
          scrollY={shared(0)}
          onOpenSearch={jest.fn()}
          onCloseSearch={jest.fn()}
          headerHeight={HEADER_HEIGHT}
          revealHeight={shared(SEARCH_PILL_HEIGHT)}
        />,
      )
    })

    expect(focus).not.toHaveBeenCalled()
  })
})

describe('<PlaylistSearchItem> escape', () => {
  test('closes a revealed pill on web', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onCloseSearch = jest.fn()
      await renderItem({ isVisible: true, onCloseSearch, revealHeight: SEARCH_PILL_HEIGHT })

      await act(async () => {
        dom.dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onCloseSearch).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('leaves a collapsed pill alone', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onCloseSearch = jest.fn()
      await renderItem({ onCloseSearch })

      await act(async () => {
        dom.dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onCloseSearch).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })
})

describe('<PlaylistSearchItem> non-touch search field', () => {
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

  test('omits the collapsed open-search button on desktop web', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === '(pointer: fine)' }) },
      writable: true,
    })
    try {
      const { queryByLabelText } = await renderItem({ isVisible: false })

      expect(queryByLabelText(OPEN_SEARCH_LABEL)).toBeNull()
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('omits the collapsed open-search button on TV', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
    isTvSpy.mockReturnValue(true)
    const { queryByLabelText } = await renderItem({ isVisible: false })

    expect(queryByLabelText(OPEN_SEARCH_LABEL)).toBeNull()
  })

  test('keeps the collapsed open-search button on touch platforms', async () => {
    const { getByLabelText } = await renderItem({ isVisible: false })

    expect(getByLabelText(OPEN_SEARCH_LABEL)).toBeTruthy()
  })

  test('keeps the collapsed open-search button on a touch web browser', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: () => ({ matches: false }) },
      writable: true,
    })
    try {
      const { getByLabelText } = await renderItem({ isVisible: false })

      expect(getByLabelText(OPEN_SEARCH_LABEL)).toBeTruthy()
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('flips the open-search button live in both directions without a reload', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { getByLabelText, queryByLabelText } = await renderItem({ isVisible: false })

      expect(queryByLabelText(OPEN_SEARCH_LABEL)).toBeNull()

      await act(async () => {
        media.set({ fine: false, hover: false })
      })
      expect(getByLabelText(OPEN_SEARCH_LABEL)).toBeTruthy()

      await act(async () => {
        media.set({ fine: true, hover: true })
      })
      expect(queryByLabelText(OPEN_SEARCH_LABEL)).toBeNull()
    } finally {
      media.restore()
    }
  })

  test('omits the collapsed open-search button on a desktop with a touchscreen', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 5 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === '(pointer: fine)' }) },
      writable: true,
    })
    try {
      const { queryByLabelText } = await renderItem({ isVisible: false })

      expect(queryByLabelText(OPEN_SEARCH_LABEL)).toBeNull()
    } finally {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })
})
