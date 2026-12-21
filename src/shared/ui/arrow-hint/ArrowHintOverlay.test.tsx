import { act, screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { getSharedTestCtx, renderWithProviders } from '../../mocks'
import { ArrowHintOverlay } from './ArrowHintOverlay'

const ARROW_ATTRIBUTE = 'data-arrow-hint'
const TABBAR_RECT = { height: 60, left: 100, top: 700, width: 80 }
const SLIDER_RECT = { height: 200, left: 200, top: 400, width: 160 }
const ISLAND_RECT = { height: 56, left: 40, top: 800, width: 500 }
const PILL_BUTTON_1_RECT = { height: 48, left: 60, top: 804, width: 48 }
const PILL_BUTTON_2_RECT = { height: 48, left: 120, top: 804, width: 48 }
const PILL_ACTION = 'по кнопкам'

interface Rect {
  height: number
  left: number
  top: number
  width: number
}

const memberOf = (group: string, rect: Rect, containerRect?: Rect) => {
  const container = {
    getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? group : null),
    getBoundingClientRect: () => containerRect ?? rect,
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

  test('shows the right hint above a focused tab-bar or pill member, never for sliders', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()
    expect(screen.getByText('по вкладкам')).toBeTruthy()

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

  test('keeps the tab-bar chip centered above the focused button without a fixed width', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_RECT))
    await fire('focusin')

    const layer = findChipLayerStyle(screen.getByText('по вкладкам'))
    expect(layer).toMatchObject({
      alignItems: 'center',
      left: TABBAR_RECT.left + TABBAR_RECT.width / 2,
      top: TABBAR_RECT.top - 36,
      transform: [{ translateX: '-50%' }],
    })
    expect(layer?.width).toBeUndefined()
    expect(layer?.maxWidth).toBeUndefined()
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
})
