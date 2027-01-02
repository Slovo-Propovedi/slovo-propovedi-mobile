import { act, fireEvent, screen, within } from '@testing-library/react-native'
import { createRef, useState } from 'react'
import { Dimensions, Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { withTiming } from 'react-native-reanimated'
import { createKeyDownEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { spyOnMeasureInWindow } from '../../mocks/measure'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { AnchoredDropdown } from './AnchoredDropdown'
import { getAnchoredSurfaceStyle } from './anchoredDropdownStyles'
import { MENU_MAX_HEIGHT_ABSOLUTE } from './computeMenuPosition'
import { MENU_MAX_WIDTH, MENU_TOUCH_GLOW_SIZE_RATIO } from './menuConstants'

const BACKDROP_TEST_ID = 'anchored-dropdown-backdrop'
const CONTENT_TEST_ID = 'anchored-dropdown-content'
const DIM_LAYER_TEST_ID = 'anchored-dropdown-dim'
const GESTURE_ROOT_TEST_ID = 'anchored-dropdown-gesture-root'
const MENU_TEST_ID = 'anchored-dropdown-menu'
const TOUCH_GLOW_TEST_ID = 'anchored-dropdown-touch-glow'
const WINDOW_HEIGHT = 844
const WINDOW_WIDTH = 390

const baseAnchor = { height: 36, width: 44, x: 300, y: 500 }

let mockTopInset = 0

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: mockTopInset }),
  }
})

const mockArrowFocusResult: {
  current: {
    menuProps: { onKeyDown: (event: unknown) => void; ref: (node: null | ViewInstance) => void }
  } | null
} = { current: null }

jest.mock('../../lib/arrow-group', () => {
  const actual = jest.requireActual('../../lib/arrow-group')

  return {
    ...actual,
    useMenuArrowFocus: (options: unknown) => {
      const result = actual.useMenuArrowFocus(options)
      mockArrowFocusResult.current = result

      return result
    },
  }
})

const mockedWithTiming = withTiming as jest.Mock
const defaultWithTimingImpl = mockedWithTiming.getMockImplementation()

// Holds the close-timing completion open so tests can observe the closing
// phase (the shared mock completes withTiming synchronously).
const deferCloseTiming = () => {
  const callbacks: Array<(finished: boolean) => void> = []
  mockedWithTiming.mockImplementation(
    (toValue: unknown, _config: unknown, callback?: (finished: boolean) => void) => {
      if (callback) callbacks.push(callback)

      return toValue
    },
  )

  return callbacks
}

const ControlledMenu = ({
  onClose,
  startVisible = true,
}: {
  onClose: () => void
  startVisible?: boolean
}) => {
  const [visible, setVisible] = useState(startVisible)

  return (
    <AnchoredDropdown
      visible={visible}
      anchor={baseAnchor}
      testID={MENU_TEST_ID}
      onClose={() => {
        onClose()
        setVisible(false)
      }}
    >
      <Text>Menu item</Text>
    </AnchoredDropdown>
  )
}

const renderMenu = async (props?: Partial<React.ComponentProps<typeof AnchoredDropdown>>) =>
  renderWithProviders(
    <AnchoredDropdown
      visible
      anchor={baseAnchor}
      onClose={jest.fn()}
      testID={MENU_TEST_ID}
      {...props}
    >
      <Text>Menu item</Text>
    </AnchoredDropdown>,
  )

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.autoFocus === true &&
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  ) ?? []

const measureMenu = async (height = 100) => {
  await fireEvent(screen.getByTestId(MENU_TEST_ID), 'layout', {
    nativeEvent: { layout: { height, width: 160, x: 0, y: 0 } },
  })
}

const getMenuStyle = () => StyleSheet.flatten(screen.getByTestId(MENU_TEST_ID).props.style)

describe('<AnchoredDropdown>', () => {
  beforeEach(() => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: WINDOW_HEIGHT,
      scale: 1,
      width: WINDOW_WIDTH,
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
    mockedWithTiming.mockImplementation(defaultWithTimingImpl)
  })

  test('renders nothing when visible is false', async () => {
    await renderMenu({ visible: false })

    expect(screen.queryByTestId(MENU_TEST_ID)).toBeNull()
  })

  test('renders nothing when anchor is null', async () => {
    await renderMenu({ anchor: null })

    expect(screen.queryByTestId(MENU_TEST_ID)).toBeNull()
  })

  test('hides menu until its height is measured', async () => {
    await renderMenu()

    expect(getMenuStyle()).toMatchObject({ opacity: 0, pointerEvents: 'none' })
  })

  test('places menu ABOVE the anchor by default', async () => {
    await renderMenu()

    await measureMenu(100)

    expect(getMenuStyle()).toMatchObject({ right: 30, top: 396 })
  })

  test('threads anchorContentInset into the horizontal position', async () => {
    await renderMenu({ anchorContentInset: 16 })

    await measureMenu(100)

    // Base right is 30; the glyph sits 16px inside the anchor button's right edge.
    expect(getMenuStyle()).toMatchObject({ right: 46 })
  })

  test('clamps to the top gap when the anchor is near the screen top', async () => {
    await renderMenu({ anchor: { height: 36, width: 44, x: 300, y: 50 } })

    await measureMenu(100)

    // No down-flip: the menu stays above and sits as high as possible (gap).
    expect(getMenuStyle()).toMatchObject({ right: 30, top: 4 })
  })

  test('clamps the menu top below the safe-area status bar', async () => {
    mockTopInset = 43
    try {
      await renderMenu({ anchor: { height: 36, width: 44, x: 300, y: 50 } })

      await measureMenu(100)

      // Clamp minimum is gap (4) + safe-area top (43): 47.
      expect(getMenuStyle()).toMatchObject({ right: 30, top: 47 })
    } finally {
      mockTopInset = 0
    }
  })

  test('clamps menu top to the gap at the exact above/below boundary', async () => {
    await renderMenu({ anchor: { height: 36, width: 44, x: 300, y: 104 } })

    await measureMenu(100)

    expect(getMenuStyle()).toMatchObject({ right: 30, top: 4 })
  })

  test('clamps menu top so a tall menu stays inside the window', async () => {
    await renderMenu({ anchor: { height: 36, width: 44, x: 300, y: 500 } })

    await measureMenu(800)

    // Above placement always: preferred = 500-800-4 = -304 → clamp to top gap 4.
    expect(getMenuStyle()).toMatchObject({ top: 4 })
  })

  test('caps the menu height to the window minus both gap margins on a short viewport', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 500,
      scale: 1,
      width: 390,
    })
    await renderMenu()

    expect(getMenuStyle()).toMatchObject({ maxHeight: 492 })
  })

  test('caps the menu height at the absolute ceiling even when the menu is taller', async () => {
    await renderMenu()
    await measureMenu(800)

    expect(getMenuStyle()).toMatchObject({ maxHeight: MENU_MAX_HEIGHT_ABSOLUTE })
  })

  test('caps the menu width at 70% of the screen width', async () => {
    await renderMenu()

    expect(getMenuStyle()).toMatchObject({ maxWidth: WINDOW_WIDTH * 0.7 })
  })

  test('uses the absolute width ceiling on a desktop viewport', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 900,
      scale: 1,
      width: 1440,
    })
    await renderMenu()

    expect(getMenuStyle()).toMatchObject({ maxWidth: MENU_MAX_WIDTH })
  })

  test('clamps menu right so it stays inside the window on the left edge', async () => {
    await renderMenu({ anchor: { height: 36, width: 44, x: 0, y: 500 } })

    await measureMenu(100)

    // preferredRight = 390-0-44-16 = 330; clamp max = 390-160-4 = 226
    expect(getMenuStyle()).toMatchObject({ right: 226 })
  })

  test('clamps menu right so it stays inside the window on the right edge', async () => {
    await renderMenu({ anchor: { height: 36, width: 44, x: 346, y: 500 } })

    await measureMenu(100)

    // preferredRight = 390-346-44-16 = -16; clamp min = 4
    expect(getMenuStyle()).toMatchObject({ right: 4 })
  })

  test('re-anchors to the button when the window resizes', async () => {
    const anchorRef = createRef<ViewInstance>()
    const measureInWindow = spyOnMeasureInWindow().mockImplementation(cb => {
      cb(300, 500, 44, 36)
    })

    await renderWithProviders(
      <View ref={anchorRef} collapsable={false}>
        <Text>Trigger</Text>
        <AnchoredDropdown
          visible
          anchor={baseAnchor}
          onClose={jest.fn()}
          anchorRef={anchorRef}
          testID={MENU_TEST_ID}
        >
          <Text>Menu item</Text>
        </AnchoredDropdown>
      </View>,
    )
    await measureMenu(100)

    expect(getMenuStyle()).toMatchObject({ right: 30, top: 396 })

    measureInWindow.mockImplementation(cb => {
      cb(150, 300, 44, 36)
    })

    // useWindowDimensions re-syncs from Dimensions.get on every change, so the
    // mock must return the new window before the resize event fires.
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 900,
      scale: 1,
      width: 500,
    })

    await act(async () => {
      Dimensions.set({
        screen: { fontScale: 1, height: 900, scale: 1, width: 500 },
        window: { fontScale: 1, height: 900, scale: 1, width: 500 },
      })
    })

    // Button moved to x=150, y=300 in a 500×900 window:
    // preferredRight = 500-150-44-16 = 290; top = 300-100-4 = 196
    expect(getMenuStyle()).toMatchObject({ right: 290, top: 196 })
  })

  test('backdrop press calls onClose', async () => {
    const onClose = jest.fn()
    await renderMenu({ onClose })

    fireEvent.press(screen.getByTestId(BACKDROP_TEST_ID))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('backdrop is not keyboard-focusable', async () => {
    await renderMenu()

    expect(screen.getByTestId(BACKDROP_TEST_ID).props.tabIndex).toBe(-1)
  })

  test('paints no dim over the content, keeping the transparent backdrop and the gesture root', async () => {
    await renderMenu()

    expect(screen.queryByTestId(DIM_LAYER_TEST_ID)).toBeNull()
    expect(StyleSheet.flatten(screen.getByTestId(BACKDROP_TEST_ID).props.style)).not.toHaveProperty(
      'backgroundColor',
    )
    expect(screen.getByTestId(GESTURE_ROOT_TEST_ID)).toBeTruthy()
  })

  test('renders a non-interactive full-width touch glow clipped inside the menu surface', async () => {
    await renderMenu()
    const menu = screen.getByTestId(MENU_TEST_ID)
    const fallbackGlow = within(menu).getByTestId(TOUCH_GLOW_TEST_ID)

    expect(fallbackGlow.props.pointerEvents).toBe('none')
    // Before the first layout the glow uses the max menu width × ratio.
    expect(StyleSheet.flatten(fallbackGlow.props.style)).toMatchObject({
      aspectRatio: 1,
      borderRadius: 999,
      width: MENU_MAX_WIDTH * MENU_TOUCH_GLOW_SIZE_RATIO,
      zIndex: 1,
    })

    await measureMenu(100)

    // Measured menu width 160 → glow diameter 160 × ratio.
    const glow = within(screen.getByTestId(MENU_TEST_ID)).getByTestId(TOUCH_GLOW_TEST_ID)
    expect(StyleSheet.flatten(glow.props.style)).toMatchObject({
      aspectRatio: 1,
      width: 160 * MENU_TOUCH_GLOW_SIZE_RATIO,
    })
    expect(getMenuStyle()).toMatchObject({ overflow: 'hidden' })
  })

  test('wraps the menu content in an animated layer for the drag slide (morph start)', async () => {
    await renderMenu()
    const menu = screen.getByTestId(MENU_TEST_ID)
    const content = within(menu).getByTestId(CONTENT_TEST_ID)

    // Before unfold completes content is hidden (one-surface morph: icon fades,
    // items crossfade in late). Initial scale==startScale => opacity 0.
    expect(StyleSheet.flatten(content.props.style)).toMatchObject({
      flexShrink: 1,
      opacity: 0,
      transform: [{ translateX: 0 }, { translateY: 0 }],
    })
  })

  test('lays the content out at the final menu width pinned right so the size morph only clips it', async () => {
    await renderMenu()
    const menu = screen.getByTestId(MENU_TEST_ID)
    const content = within(menu).getByTestId(CONTENT_TEST_ID)

    expect(StyleSheet.flatten(content.props.style)).toMatchObject({
      alignSelf: 'flex-end',
      width: WINDOW_WIDTH * 0.7,
    })
  })

  test('unmounts after the close animation completes', async () => {
    const { rerender } = await renderMenu()
    await measureMenu(100)

    await act(async () => {
      rerender(
        <AnchoredDropdown
          visible={false}
          anchor={baseAnchor}
          onClose={jest.fn()}
          testID={MENU_TEST_ID}
        >
          <Text>Menu item</Text>
        </AnchoredDropdown>,
      )
    })

    expect(screen.queryByTestId(MENU_TEST_ID)).toBeNull()
  })

  test('keeps the menu mounted and non-interactive while closing', async () => {
    const callbacks = deferCloseTiming()
    const onClose = jest.fn()
    await renderWithProviders(<ControlledMenu onClose={onClose} />)
    await measureMenu(100)

    await fireEvent.press(screen.getByTestId(BACKDROP_TEST_ID))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId(MENU_TEST_ID)).toBeTruthy()
    expect(getMenuStyle()).toMatchObject({ pointerEvents: 'none' })
    expect(screen.getByTestId(BACKDROP_TEST_ID).props.pointerEvents).toBe('none')

    await act(async () => {
      callbacks.forEach(callback => callback(true))
    })

    expect(screen.queryByTestId(MENU_TEST_ID)).toBeNull()
  })

  test('ignores repeated close triggers while the close animation runs', async () => {
    const callbacks = deferCloseTiming()
    const onClose = jest.fn()
    await renderWithProviders(<ControlledMenu onClose={onClose} />)
    await measureMenu(100)

    await fireEvent.press(screen.getByTestId(BACKDROP_TEST_ID))
    expect(onClose).toHaveBeenCalledTimes(1)

    await fireEvent.press(screen.getByTestId(BACKDROP_TEST_ID))
    const modalNode = screen.root?.queryAll(
      node => typeof node.props.onRequestClose === 'function',
      { includeSelf: true },
    )[0]
    await act(async () => {
      modalNode?.props.onRequestClose?.()
    })

    expect(onClose).toHaveBeenCalledTimes(1)

    await act(async () => {
      callbacks.forEach(callback => callback(true))
    })
    await act(async () => {
      callbacks.forEach(callback => callback(true))
    })

    expect(screen.queryByTestId(MENU_TEST_ID)).toBeNull()
  })
})

describe('<AnchoredDropdown> web menu semantics', () => {
  test('exposes a menu role and keyboard handler on the container', async () => {
    const { restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderMenu()
      const menu = screen.getByTestId(MENU_TEST_ID)

      expect(menu.props.accessibilityRole).toBe('menu')
      expect(typeof menu.props.onKeyDown).toBe('function')
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})

describe('<AnchoredDropdown> web Tab trap', () => {
  test('Tab on the last item wraps to the first and keeps the menu open', async () => {
    const { restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })
      const first = { focus: jest.fn() }
      const last = { focus: jest.fn() }
      const container = {
        contains: (target: unknown) => target === container || target === first || target === last,
        querySelectorAll: jest.fn(() => [first, last]),
      }
      await act(async () => {
        mockArrowFocusResult.current?.menuProps.ref(container as unknown as ViewInstance)
      })
      const tab = createKeyDownEvent('Tab')
      await act(async () => {
        mockArrowFocusResult.current?.menuProps.onKeyDown({ ...tab, target: last })
      })

      expect(first.focus).toHaveBeenCalledTimes(1)
      expect(tab.preventDefault).toHaveBeenCalledTimes(1)
      expect(onClose).not.toHaveBeenCalled()
      expect(screen.getByTestId(MENU_TEST_ID)).toBeTruthy()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})

describe('<AnchoredDropdown> web Escape handling', () => {
  test('Escape on web closes the dropdown via onClose', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape does not close the dropdown when visible is false', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose, visible: false })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held does not close the dropdown', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape is ignored while the close animation runs', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      deferCloseTiming()
      const onClose = jest.fn()
      await renderWithProviders(<ControlledMenu onClose={onClose} />)
      await measureMenu(100)

      await fireEvent.press(screen.getByTestId(BACKDROP_TEST_ID))
      expect(onClose).toHaveBeenCalledTimes(1)

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
      mockedWithTiming.mockImplementation(defaultWithTimingImpl)
    }
  })

  test('Escape on native does not close the dropdown', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })
})

describe('<AnchoredDropdown> TV menu focus', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
  })

  afterEach(() => {
    isTvSpy.mockRestore()
  })

  test('traps D-pad focus inside the open menu', async () => {
    await renderMenu()

    expect(findFocusGuide()).toHaveLength(1)
  })

  test('requests preferred focus on the guide only after the menu has laid out', async () => {
    await renderMenu()

    expect(findFocusGuide()[0]?.props.hasTVPreferredFocus).toBe(false)

    await measureMenu(100)

    expect(findFocusGuide()[0]?.props.hasTVPreferredFocus).toBe(true)
  })

  test('does not wrap the menu in a TV focus guide off TV', async () => {
    isTvSpy.mockReturnValue(false)
    await renderMenu()

    expect(findFocusGuide()).toHaveLength(0)
  })

  test('omits the gesture root on TV', async () => {
    await renderMenu()

    expect(screen.queryByTestId(GESTURE_ROOT_TEST_ID)).toBeNull()
  })

  test('omits the touch glow on TV', async () => {
    await renderMenu()

    expect(screen.queryByTestId(TOUCH_GLOW_TEST_ID)).toBeNull()
  })

  test('keeps the menu hidden and non-interactive until it is measured', async () => {
    await renderMenu()

    expect(getMenuStyle()).toMatchObject({ opacity: 0, pointerEvents: 'none' })
  })

  test('returns focus to the invoker ref after the menu closes', async () => {
    const requestTVFocus = jest.fn()
    const returnFocusRef = {
      current: { requestTVFocus } as unknown as ViewInstance,
    }
    const { rerender } = await renderMenu({ returnFocusRef })

    await act(async () => {
      rerender(
        <AnchoredDropdown
          visible={false}
          anchor={baseAnchor}
          onClose={jest.fn()}
          testID={MENU_TEST_ID}
          returnFocusRef={returnFocusRef}
        >
          <Text>Menu item</Text>
        </AnchoredDropdown>,
      )
    })

    expect(requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('closes on the modal back request', async () => {
    const onClose = jest.fn()
    await renderMenu({ onClose })

    const modalNode = screen.root?.queryAll(
      node => typeof node.props.onRequestClose === 'function',
      { includeSelf: true },
    )[0]

    expect(modalNode).toBeDefined()
    await act(async () => {
      modalNode?.props.onRequestClose()
    })

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('getAnchoredSurfaceStyle width floor', () => {
  const baseStyleParams = {
    isMeasured: true,
    isOpen: true,
    maxHeight: 400,
    position: { right: 0, top: 0 },
  }

  test('pins the surface minWidth to the dynamic cap on a phone viewport', () => {
    const style = getAnchoredSurfaceStyle({
      ...baseStyleParams,
      viewport: { dx: 0, dy: 0, height: 844, width: 390 },
    })

    expect(style).toMatchObject({ maxWidth: 273, minWidth: 273 })
  })

  test('pins the surface minWidth to the absolute ceiling on a desktop viewport', () => {
    const style = getAnchoredSurfaceStyle({
      ...baseStyleParams,
      viewport: { dx: 0, dy: 0, height: 900, width: 1440 },
    })

    expect(style).toMatchObject({ maxWidth: MENU_MAX_WIDTH, minWidth: MENU_MAX_WIDTH })
  })

  test('drops the legacy fixed 180px minimum width', () => {
    const style = getAnchoredSurfaceStyle({
      ...baseStyleParams,
      viewport: { dx: 0, dy: 0, height: 844, width: 390 },
    })

    expect(style.minWidth).not.toBe(180)
  })
})
