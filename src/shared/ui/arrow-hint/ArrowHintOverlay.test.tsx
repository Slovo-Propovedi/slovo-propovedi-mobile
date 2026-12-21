import { act, screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { getSharedTestCtx, installManualFrames, renderWithProviders } from '../../mocks'
import { ArrowHintOverlay } from './ArrowHintOverlay'

const ARROW_ATTRIBUTE = 'data-arrow-hint'
const CONTENT_ATTRIBUTE = 'data-arrow-hint-content'
const TABBAR_RECT = { height: 81, left: 0, top: 8, width: 1440 }
const TABBAR_CONTENT_RECT = { height: 48, left: 554, top: 16, width: 332 }
const TABBAR_BUTTON_1_RECT = { height: 48, left: 564, top: 16, width: 88 }
const TABBAR_BUTTON_2_RECT = { height: 48, left: 652, top: 16, width: 88 }
const SLIDER_RECT = { height: 200, left: 200, top: 400, width: 160 }
const ISLAND_RECT = { height: 56, left: 40, top: 800, width: 500 }
const PILL_BUTTON_1_RECT = { height: 48, left: 60, top: 804, width: 48 }
const PILL_BUTTON_2_RECT = { height: 48, left: 120, top: 804, width: 48 }
const PILL_ACTION = 'по кнопкам'
const TABBAR_ACTION = 'по вкладкам'

interface Rect {
  height: number
  left: number
  top: number
  width: number
}

const memberOf = (group: string, rect: Rect, containerRect?: Rect, contentRect?: Rect) => {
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
      top: TABBAR_RECT.top + TABBAR_RECT.height + 10,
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

  test('coalesces scroll updates into one animation frame', async () => {
    const frames = installManualFrames()
    try {
      await renderWithProviders(<ArrowHintOverlay />)
      const islandRect = jest.fn(() => ISLAND_RECT)
      const container = {
        getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? 'pill' : null),
        getBoundingClientRect: islandRect,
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
