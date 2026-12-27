import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { installFakePointerMedia } from 'shared/lib/testing'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { toursDisabledAtom } from 'shared/model'
import { COLORS, INDENTS, LightTheme, PLAYER_SIZES, RADIUSES, withAlpha } from 'shared/ui/theme'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { createStyles } from '../ExpandablePlayer/styles'
import { HeaderOverlay } from './HeaderOverlay'

const mockHelpProps: Array<{ iconSize?: number; tintColor?: unknown }> = []
const mockOpenTours = jest.fn()
const mockCollapse = jest.fn()
const COLLAPSE_LABEL = 'Свернуть плеер'
const mockHelpLabel = 'Онбординг и помощь'

jest.mock('features/onboarding', () => {
  const { createElement, Fragment } = jest.requireActual('react')
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    HelpHeaderButton: (props: { iconSize?: number; tintColor?: unknown }) => {
      mockHelpProps.push(props)

      return createElement(
        Pressable,
        { accessibilityLabel: mockHelpLabel, onPress: mockOpenTours },
        createElement(Text, null, 'help'),
      )
    },
    OnboardingTarget: ({ children, id }: { children?: ReactNode; id?: string }) =>
      createElement(
        Fragment,
        null,
        id === undefined ? null : createElement(Text, null, `ONBOARDING_TARGET:${id}`),
        children,
      ),
  }
})
jest.mock('./StopAllCachingButton', () => ({ StopAllCachingButton: () => null }))

const LEFT_INSET = 24
const RIGHT_INSET = 36
const TOP_INSET = 8
const RETIRED_PLATE_LABEL = 'следующая проповедь'
const GRABBER_WIDTH = 48
const GRABBER_HEIGHT = 4
const GRABBER_FILL = withAlpha(COLORS.white, 0.5)
const FAVORITE_CHIP_SIZE = 31
const FAVORITE_CHIP_FILL = withAlpha('#ffffff', 0.25)

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const renderOverlay = (
  ctx?: ReturnType<typeof createCtx>,
  progressValue = 1,
  geometry = makeGeometry(),
) =>
  renderWithProviders(
    <ExpandFlightProvider value={geometry}>
      <HeaderOverlay
        onCollapse={mockCollapse}
        styles={createStyles(LightTheme)}
        progress={makeMutable(progressValue)}
        insets={{ left: LEFT_INSET, right: RIGHT_INSET, top: TOP_INSET }}
      />
    </ExpandFlightProvider>,
    ctx ? { ctx } : undefined,
  )

beforeEach(() => {
  mockHelpProps.length = 0
  mockOpenTours.mockClear()
  mockCollapse.mockClear()
})

describe('<HeaderOverlay> lateral safe-area insets', () => {
  test('pushes the help button in from the right safe area', async () => {
    const { getByLabelText } = await renderOverlay()

    const helpSlot = getByLabelText(mockHelpLabel).parent?.parent

    expect(StyleSheet.flatten(helpSlot?.props.style).right).toBe(RIGHT_INSET + INDENTS.medium)
  })

  test('does not render the removed next-sermon plate', async () => {
    const { queryByText } = await renderOverlay()

    expect(queryByText(RETIRED_PLATE_LABEL)).toBeNull()
  })
})

describe('<HeaderOverlay> help chip', () => {
  test('puts the tour button on the favorite chip and the uniform glyph size', async () => {
    await renderOverlay()

    const chips =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.width === FAVORITE_CHIP_SIZE,
      ) ?? []
    const chipStyle = StyleSheet.flatten(chips[0]?.props.style)

    expect(chips).toHaveLength(1)
    expect(chipStyle.backgroundColor).toBe(FAVORITE_CHIP_FILL)
    expect(chipStyle.borderRadius).toBe(RADIUSES.round)
    expect(mockHelpProps[0]?.iconSize).toBe(PLAYER_SIZES.fullscreenSecondaryIconSize)
    expect(mockHelpProps[0]?.tintColor).toBe(COLORS.white)
  })

  test('keeps the tour tap wired through the chip wrapper', async () => {
    const { getByLabelText } = await renderOverlay()

    fireEvent.press(getByLabelText(mockHelpLabel))

    expect(mockOpenTours).toHaveBeenCalledTimes(1)
  })

  test('paints no chip when tours are disabled', async () => {
    const ctx = createCtx()
    toursDisabledAtom(ctx, true)

    await renderOverlay(ctx)

    const paintedChips =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.backgroundColor === FAVORITE_CHIP_FILL,
      ) ?? []

    expect(paintedChips).toHaveLength(0)
  })
})

describe('<HeaderOverlay> grabber', () => {
  test('paints a centered visual pill just under the top inset', async () => {
    await renderOverlay()

    const pill = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.width === GRABBER_WIDTH && style?.height === GRABBER_HEIGHT
    })[0]
    const style = StyleSheet.flatten(pill?.props.style)
    const anchorStyle = StyleSheet.flatten(pill?.parent?.props.style)

    expect(pill).toBeTruthy()
    expect(style.backgroundColor).toBe(GRABBER_FILL)
    expect(style.borderRadius).toBe(RADIUSES.round)
    expect(anchorStyle.top).toBe(TOP_INSET + INDENTS.low)
    expect(anchorStyle.alignItems).toBe('center')
    expect(anchorStyle.pointerEvents).toBe('none')
  })
})

describe('<HeaderOverlay> collapse chevron', () => {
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

  test('renders a top-left chevron-down with the tour button chip and collapses on press', async () => {
    enterTV()
    await renderOverlay()

    const collapse = screen.getByLabelText(COLLAPSE_LABEL)
    const slot = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.left === LEFT_INSET + INDENTS.medium && style?.top === TOP_INSET + INDENTS.low
    })[0]
    const chips =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.width === FAVORITE_CHIP_SIZE,
      ) ?? []

    expect(slot).toBeTruthy()
    expect(chips).toHaveLength(2)
    fireEvent.press(collapse)
    expect(mockCollapse).toHaveBeenCalledTimes(1)
  })

  test('renders the chevron-down on desktop web', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === '(pointer: fine)' }) },
      writable: true,
    })
    try {
      await renderOverlay()

      expect(screen.getByLabelText(COLLAPSE_LABEL)).toBeTruthy()
      expect(screen.getByText('ONBOARDING_TARGET:player-fullscreen.collapse')).toBeTruthy()
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('renders the chevron-down on a desktop with a touchscreen', async () => {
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
      await renderOverlay()

      expect(screen.getByLabelText(COLLAPSE_LABEL)).toBeTruthy()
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

  test('hides the chevron-down on a touch web browser', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: () => ({ matches: false }) },
      writable: true,
    })
    try {
      await renderOverlay()

      expect(screen.queryByLabelText(COLLAPSE_LABEL)).toBeNull()
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('flips the chevron-down live in both directions without a reload', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
    const media = installFakePointerMedia({ fine: true, hover: true })
    try {
      await renderOverlay()

      expect(screen.getByLabelText(COLLAPSE_LABEL)).toBeTruthy()

      await act(async () => {
        media.set({ fine: false, hover: false })
      })
      expect(screen.queryByLabelText(COLLAPSE_LABEL)).toBeNull()

      await act(async () => {
        media.set({ fine: true, hover: true })
      })
      expect(screen.getByLabelText(COLLAPSE_LABEL)).toBeTruthy()
    } finally {
      media.restore()
    }
  })

  test('hides the chevron-down on touch platforms', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios').restore
    await renderOverlay()

    expect(screen.queryByLabelText(COLLAPSE_LABEL)).toBeNull()
  })
})

describe('<HeaderOverlay> compensation layers', () => {
  const layerWithOrigin = (origin: string) =>
    screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.transformOrigin === origin && Array.isArray(style?.transform)
    })[0]

  test.each([{ origin: 'top left' }, { origin: 'top center' }, { origin: 'top right' }])(
    'inverts the container scale per axis on the $origin cluster layer',
    async ({ origin }) => {
      const geometry = makeGeometry()
      const progressValue = 0.5
      await renderOverlay(undefined, progressValue, geometry)

      const layer = layerWithOrigin(origin)
      const transform = StyleSheet.flatten(layer?.props.style)?.transform as Array<
        Record<string, number>
      >
      const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progressValue, geometry)

      expect(transform.find(entry => 'scaleX' in entry)?.scaleX).toBeCloseTo(1 / scaleX, 6)
      expect(transform.find(entry => 'scaleY' in entry)?.scaleY).toBeCloseTo(1 / scaleY, 6)
    },
  )

  test('keeps the identity transform at the fullscreen rest', async () => {
    await renderOverlay(undefined, 1, makeGeometry())

    for (const origin of ['top left', 'top center', 'top right']) {
      const transform = StyleSheet.flatten(layerWithOrigin(origin)?.props.style)
        ?.transform as Array<Record<string, number>>

      expect(transform).toEqual([{ scaleX: 1 }, { scaleY: 1 }])
    }
  })
})
