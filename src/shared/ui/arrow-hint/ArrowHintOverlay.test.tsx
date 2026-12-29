import { act, screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { FULLSCREEN_PLAYER_SELECTOR } from '../../lib/tab-cycle/webTabCycle.markers'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { getSharedTestCtx, installManualFrames, renderWithProviders } from '../../mocks'
import { setBarCollapsed } from '../layout/model'
import { ArrowHintOverlay } from './ArrowHintOverlay'

const ARROW_ATTRIBUTE = 'data-arrow-hint'
const CONTENT_ATTRIBUTE = 'data-arrow-hint-content'
const TABBAR_RECT = { height: 81, left: 0, top: 8, width: 1440 }
const TABBAR_CONTENT_RECT = { height: 48, left: 554, top: 16, width: 332 }
const TABBAR_BUTTON_1_RECT = { height: 48, left: 564, top: 16, width: 88 }
const TABBAR_BUTTON_2_RECT = { height: 48, left: 652, top: 16, width: 88 }
const COMPACT_TABBAR_RECT = { height: 93, left: 0, top: 751, width: 390 }
const COMPACT_CONTENT_RECT = { height: 60, left: 25, top: 759, width: 340 }
const COMPACT_TABBAR_BUTTON_RECT = { height: 60, left: 35, top: 759, width: 80 }
const PILL_RECT = { height: 48, left: 25, top: 703, width: 340 }
const PILL_BUTTON_RECT = { height: 36, left: 317, top: 709, width: 36 }
const SLIDER_RECT = { height: 200, left: 200, top: 400, width: 160 }
const ISLAND_RECT = { height: 56, left: 40, top: 800, width: 500 }
const PILL_BUTTON_1_RECT = { height: 48, left: 60, top: 804, width: 48 }
const PILL_BUTTON_2_RECT = { height: 48, left: 120, top: 804, width: 48 }
const PILL_ACTION = 'по кнопкам'
const TABBAR_ACTION = 'по вкладкам'
const PILL_HINT_SELECTOR = `[${ARROW_ATTRIBUTE}="pill"]`

let mockWindowWidth = 1440
let mockWindowHeight = 900

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

interface Rect {
  height: number
  left: number
  top: number
  width: number
}

const memberOf = (
  group: string,
  rect: Rect,
  containerRect?: Rect,
  contentRect?: Rect,
  memberCount = 2,
) => {
  const content = {
    getAttribute: (name: string) => (name === CONTENT_ATTRIBUTE ? group : null),
    getBoundingClientRect: () => contentRect ?? rect,
  }
  const container = {
    getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? group : null),
    getBoundingClientRect: () => containerRect ?? rect,
    querySelector: (selector: string) =>
      contentRect !== undefined && selector === `[${CONTENT_ATTRIBUTE}="${group}"]`
        ? content
        : null,
    querySelectorAll: () =>
      Array.from({ length: memberCount }, () => ({
        getBoundingClientRect: () => rect,
      })),
  }

  return {
    closest: (selector: string) => (selector === `[${ARROW_ATTRIBUTE}]` ? container : null),
    getBoundingClientRect: () => rect,
  }
}

const findChipLayerStyle = (node: unknown): Record<string, unknown> | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style) as Record<string, unknown> | undefined
    if (style?.position === 'absolute' && style?.zIndex === 100) return style
    current = current.parent as typeof current
  }
  return undefined
}

describe('<ArrowHintOverlay>', () => {
  let dom: ReturnType<typeof installFakeDom>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  const setActive = (active: unknown) => {
    Object.defineProperty(dom.document, 'activeElement', {
      configurable: true,
      value: active,
      writable: true,
    })
  }

  const fire = async (type: string) => {
    await act(async () => {
      dom.document.getListeners(type).forEach(listener => listener())
    })
  }

  beforeEach(() => {
    dom = installFakeDom()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    setBarCollapsed(getSharedTestCtx(), false)
    mockWindowWidth = 1440
    mockWindowHeight = 900
  })

  afterEach(() => {
    restorePlatform.restore()
    dom.restore()
  })

  test('shows the right hint for a focused tab-bar or pill member, never for sliders', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_BUTTON_1_RECT, TABBAR_RECT, TABBAR_CONTENT_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()
    expect(screen.getByText(TABBAR_ACTION)).toBeTruthy()

    // Sliders belong to the region chip: no per-element overlay chip appears.
    setActive(memberOf('slider', SLIDER_RECT))
    await fire('focusin')
    expect(screen.queryByText('между слайдерами')).toBeNull()
    expect(screen.queryByText('↑/↓')).toBeNull()

    setActive(memberOf('pill', PILL_BUTTON_1_RECT, ISLAND_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()
    expect(screen.getByText(PILL_ACTION)).toBeTruthy()
  })

  test('anchors the pill chip above-left of the island and keeps it still across button rove', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('pill', PILL_BUTTON_1_RECT, ISLAND_RECT))
    await fire('focusin')
    const labelAfterFirst = screen.getByText(PILL_ACTION)
    const layerAfterFirst = findChipLayerStyle(labelAfterFirst)
    // One chip height plus a small gap above the island, left edge aligned with it.
    expect(layerAfterFirst).toMatchObject({
      alignItems: 'flex-start',
      left: ISLAND_RECT.left,
      top: ISLAND_RECT.top - 46,
    })
    // Fit-content: the chip sizes to its items, never to a fixed button width.
    expect(layerAfterFirst?.width).toBeUndefined()
    expect(layerAfterFirst?.maxWidth).toBeUndefined()

    setActive(memberOf('pill', PILL_BUTTON_2_RECT, ISLAND_RECT))
    await fire('focusin')
    const labelAfterRove = screen.getByText(PILL_ACTION)
    expect(labelAfterRove).toBe(labelAfterFirst)
    expect(findChipLayerStyle(labelAfterRove)).toEqual(layerAfterFirst)
  })

  test('anchors the tab-bar chip below the tab bar, left-aligned with the tab content island', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_BUTTON_1_RECT, TABBAR_RECT, TABBAR_CONTENT_RECT))
    await fire('focusin')

    const layer = findChipLayerStyle(screen.getByText(TABBAR_ACTION))
    expect(layer).toMatchObject({
      alignItems: 'flex-start',
      left: TABBAR_CONTENT_RECT.left,
      top: TABBAR_RECT.top + TABBAR_RECT.height + 4,
    })
    // The tab-bar container spans the viewport: the chip never starts at its 0 edge.
    expect(layer?.left).not.toBe(TABBAR_RECT.left)
    expect(layer?.width).toBeUndefined()
    expect(layer?.maxWidth).toBeUndefined()
    expect(layer?.transform).toBeUndefined()
  })

  test('falls back to the tab-bar container left edge without an inner content marker', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_BUTTON_1_RECT, TABBAR_RECT))
    await fire('focusin')

    const layer = findChipLayerStyle(screen.getByText(TABBAR_ACTION))
    expect(layer?.left).toBe(TABBAR_RECT.left)
  })

  test('keeps the tab-bar chip static while arrows rove between tab-bar buttons', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_BUTTON_1_RECT, TABBAR_RECT, TABBAR_CONTENT_RECT))
    await fire('focusin')
    const label = screen.getByText(TABBAR_ACTION)
    const layer = findChipLayerStyle(label)

    setActive(memberOf('tabbar', TABBAR_BUTTON_2_RECT, TABBAR_RECT, TABBAR_CONTENT_RECT))
    await fire('focusin')

    expect(screen.getByText(TABBAR_ACTION)).toBe(label)
    expect(findChipLayerStyle(label)).toEqual(layer)
  })

  test('hides on pointerdown and blur', async () => {
    await renderWithProviders(<ArrowHintOverlay />)
    setActive(memberOf('pill', PILL_BUTTON_1_RECT, ISLAND_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()

    await fire('pointerdown')
    expect(screen.queryByText('←/→')).toBeNull()

    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()

    setActive(null)
    await fire('focusout')
    expect(screen.queryByText('←/→')).toBeNull()
  })

  test('hides the pill chip while the fullscreen player is open and restores it on collapse', async () => {
    const observers: Array<() => void> = []
    // eslint-disable-next-line jsdoc/require-jsdoc -- minimal MutationObserver test double
    function FakeMutationObserver(notify: () => void) {
      observers.push(notify)

      return { disconnect() {}, observe() {} }
    }
    const originalObserver = Reflect.get(globalThis, 'MutationObserver')
    Object.defineProperty(globalThis, 'MutationObserver', {
      configurable: true,
      value: FakeMutationObserver,
      writable: true,
    })
    try {
      const marker = { present: false }
      dom.document.querySelector = (selector: string) =>
        selector === FULLSCREEN_PLAYER_SELECTOR && marker.present ? { tag: 'FULLSCREEN' } : null
      await renderWithProviders(<ArrowHintOverlay />)
      setActive(memberOf('pill', PILL_BUTTON_1_RECT, ISLAND_RECT))
      await fire('focusin')
      expect(screen.getByText(PILL_ACTION)).toBeTruthy()

      marker.present = true
      await act(async () => {
        observers.forEach(notify => notify())
      })
      expect(screen.queryByText(PILL_ACTION)).toBeNull()

      marker.present = false
      await act(async () => {
        observers.forEach(notify => notify())
      })
      expect(screen.getByText(PILL_ACTION)).toBeTruthy()
    } finally {
      if (originalObserver === undefined) Reflect.deleteProperty(globalThis, 'MutationObserver')
      else
        Object.defineProperty(globalThis, 'MutationObserver', {
          configurable: true,
          value: originalObserver,
          writable: true,
        })
    }
  })

  test('hides the tab-bar chip while the fullscreen player is open', async () => {
    const marker = { present: true }
    dom.document.querySelector = (selector: string) =>
      selector === FULLSCREEN_PLAYER_SELECTOR && marker.present ? { tag: 'FULLSCREEN' } : null
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_BUTTON_1_RECT, TABBAR_RECT, TABBAR_CONTENT_RECT))
    await fire('focusin')
    expect(screen.queryByText(TABBAR_ACTION)).toBeNull()

    marker.present = false
    await fire('focusin')
    expect(screen.getByText(TABBAR_ACTION)).toBeTruthy()
  })

  test('hides when pointer input disarms keyboard modality', async () => {
    await renderWithProviders(<ArrowHintOverlay />)
    setActive(memberOf('pill', PILL_BUTTON_1_RECT, ISLAND_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()

    await act(async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), false)
    })

    expect(screen.queryByText('←/→')).toBeNull()
  })

  test('compact pill with a single button shows no arrow chip', async () => {
    mockWindowWidth = 390
    mockWindowHeight = 844
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('pill', PILL_BUTTON_RECT, PILL_RECT, undefined, 1))
    await fire('focusin')

    expect(screen.queryByText(PILL_ACTION)).toBeNull()
    expect(screen.queryByText('←/→')).toBeNull()
  })

  test('compact non-touch pill counts the persistent transport scope in its chip', async () => {
    mockWindowWidth = 390
    mockWindowHeight = 844
    await renderWithProviders(<ArrowHintOverlay />)
    const scope = {
      querySelectorAll: () => [{ getBoundingClientRect: () => PILL_BUTTON_2_RECT }],
    }
    const container = {
      getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? 'pill' : null),
      getBoundingClientRect: () => PILL_RECT,
      ownerDocument: { querySelectorAll: () => [scope] },
      querySelectorAll: () => [{ getBoundingClientRect: () => PILL_BUTTON_RECT }],
    }
    const member = {
      closest: (selector: string) => (selector === `[${ARROW_ATTRIBUTE}]` ? container : null),
      getBoundingClientRect: () => PILL_BUTTON_RECT,
    }
    setActive(member)
    await fire('focusin')

    expect(screen.getByText(PILL_ACTION)).toBeTruthy()
    expect(findChipLayerStyle(screen.getByText(PILL_ACTION))).toMatchObject({
      left: PILL_RECT.left,
      top: PILL_RECT.top - 46,
    })
  })

  test('compact non-touch pill hides the chip when the scope adds only inert members', async () => {
    mockWindowWidth = 390
    mockWindowHeight = 844
    await renderWithProviders(<ArrowHintOverlay />)
    const inertMember = {
      closest: (selector: string) => (selector.includes('inert') ? {} : null),
      getBoundingClientRect: () => PILL_BUTTON_2_RECT,
    }
    const scope = { querySelectorAll: () => [inertMember] }
    const container = {
      getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? 'pill' : null),
      getBoundingClientRect: () => PILL_RECT,
      ownerDocument: { querySelectorAll: () => [scope] },
      querySelectorAll: () => [{ getBoundingClientRect: () => PILL_BUTTON_RECT }],
    }
    const member = {
      closest: (selector: string) => (selector === `[${ARROW_ATTRIBUTE}]` ? container : null),
      getBoundingClientRect: () => PILL_BUTTON_RECT,
    }
    setActive(member)
    await fire('focusin')

    expect(screen.queryByText(PILL_ACTION)).toBeNull()
  })

  test('compact tab bar anchors its chip above the mini player', async () => {
    mockWindowWidth = 390
    mockWindowHeight = 844
    const pillNode = { getBoundingClientRect: () => PILL_RECT }
    dom.document.querySelector = (selector: string) =>
      selector === PILL_HINT_SELECTOR ? pillNode : null
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(
      memberOf('tabbar', COMPACT_TABBAR_BUTTON_RECT, COMPACT_TABBAR_RECT, COMPACT_CONTENT_RECT, 4),
    )
    await fire('focusin')

    const layer = findChipLayerStyle(screen.getByText(TABBAR_ACTION))
    expect(layer).toMatchObject({
      alignItems: 'flex-start',
      left: COMPACT_CONTENT_RECT.left,
      top: PILL_RECT.top - 46,
    })
  })

  test('compact tab bar without a mini player anchors above the tab bar container', async () => {
    mockWindowWidth = 390
    mockWindowHeight = 844
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(
      memberOf('tabbar', COMPACT_TABBAR_BUTTON_RECT, COMPACT_TABBAR_RECT, COMPACT_CONTENT_RECT, 4),
    )
    await fire('focusin')

    const layer = findChipLayerStyle(screen.getByText(TABBAR_ACTION))
    expect(layer?.top).toBe(COMPACT_TABBAR_RECT.top - 46)
  })

  test('merged compact bottom line shows no tab-bar chip while the bar is collapsed', async () => {
    mockWindowWidth = 390
    mockWindowHeight = 844
    setBarCollapsed(getSharedTestCtx(), true)
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(
      memberOf(
        'tabbar',
        COMPACT_TABBAR_BUTTON_RECT,
        COMPACT_TABBAR_RECT,
        { height: 48, left: 36, top: 771, width: 48 },
        4,
      ),
    )
    await fire('focusin')

    expect(screen.queryByText(TABBAR_ACTION)).toBeNull()
    expect(screen.queryByText('←/→')).toBeNull()
  })

  test('coalesces scroll updates into one animation frame', async () => {
    const frames = installManualFrames()
    try {
      await renderWithProviders(<ArrowHintOverlay />)
      const islandRect = jest.fn(() => ISLAND_RECT)
      const container = {
        getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? 'pill' : null),
        getBoundingClientRect: islandRect,
        querySelectorAll: () => [
          { getBoundingClientRect: () => PILL_BUTTON_1_RECT },
          { getBoundingClientRect: () => PILL_BUTTON_2_RECT },
        ],
      }
      const member = {
        closest: (selector: string) => (selector === `[${ARROW_ATTRIBUTE}]` ? container : null),
        getBoundingClientRect: () => PILL_BUTTON_1_RECT,
      }
      setActive(member)
      await fire('focusin')
      expect(screen.getByText(PILL_ACTION)).toBeTruthy()
      islandRect.mockClear()

      await act(async () => {
        dom.window.getListeners('scroll').forEach(listener => listener({ target: null }))
        dom.window.getListeners('scroll').forEach(listener => listener({ target: null }))
      })
      // No synchronous rect read inside the scroll events.
      expect(islandRect).not.toHaveBeenCalled()
      expect(frames.pending()).toBe(1)

      await act(async () => {
        frames.flush()
      })
      expect(islandRect).toHaveBeenCalledTimes(1)
    } finally {
      frames.restore()
    }
  })
})
