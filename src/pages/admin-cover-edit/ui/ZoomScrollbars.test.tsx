import { act, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { GLASS } from 'shared/ui'
import { DarkTheme, LightTheme, type ThemeColors, withAlpha } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { ZoomScrollbars } from './ZoomScrollbars'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: (index?: number) => Record<string, unknown>
    pans: () => Record<string, unknown>[]
    reset: () => void
  }
}

const VERTICAL = 0
const HORIZONTAL = 1
const SLOP_ALONG_BAR = 16
const ISLAND_RECT = { height: 56, left: 224, top: 16, width: 160 }
const ZOOM_ISLAND_RECT = { height: 56, left: 120, top: 328, width: 160 }
const CONTENT = { height: 300, width: 300 }
const VIEWPORT = { height: 400, width: 400 }

const renderBars = async (zoomScale = 2, themed?: { isLight: boolean; theme: ThemeColors }) => {
  const panX = makeMutable(0)
  const panY = makeMutable(0)
  const zoom = makeMutable(zoomScale)

  const result = await renderWithProviders(
    <ZoomScrollbars
      panX={panX}
      panY={panY}
      zoom={zoom}
      zoomScale={zoomScale}
      islandRect={ISLAND_RECT}
      contentWidth={CONTENT.width}
      contentHeight={CONTENT.height}
      viewportWidth={VIEWPORT.width}
      viewportHeight={VIEWPORT.height}
      zoomIslandRect={ZOOM_ISLAND_RECT}
    />,
    themed === undefined
      ? undefined
      : {
          AdditionalWrapper: ({ children }: { children?: ReactNode }) => (
            <ThemeContext.Provider
              value={{
                currentTheme: themed.theme,
                isLight: themed.isLight,
                themeMode: themed.isLight ? 'light' : 'dark',
              }}
            >
              {children}
            </ThemeContext.Provider>
          ),
        },
  )

  return { panX, panY, unmount: result.unmount }
}

const gestureCallback = (index: number, name: string) => {
  const callback = __gestureMock.pan(index)[name]

  return typeof callback === 'function' ? (callback as (...args: unknown[]) => unknown) : undefined
}

const drag = async (index: number, event: Record<string, number>) => {
  await act(async () => {
    gestureCallback(index, 'onStart')?.({})
    gestureCallback(index, 'onUpdate')?.(event)
  })
}

describe('<ZoomScrollbars>', () => {
  beforeEach(() => __gestureMock.reset())

  test('drags the vertical thumb into the clamped pan range', async () => {
    const { panY } = await renderBars()

    await drag(VERTICAL, { translationY: 15 })

    // 2× of the 200 pt content spans 400 pt; 15 pt of thumb travel is ~38 pt of pan.
    expect(panY.value).toBeCloseTo(-38.14, 1)
    expect(panY.value).toBeGreaterThanOrEqual(-200)
  })

  test('drags the horizontal thumb and clamps at the edge', async () => {
    const { panX } = await renderBars()

    await drag(HORIZONTAL, { translationX: 90 })

    expect(panX.value).toBe(-100)
  })

  test('omits an axis with nothing to scroll', async () => {
    await renderBars(1)

    expect(__gestureMock.pans()).toHaveLength(0)
  })

  test('renders both bars in the island-free viewer layout', async () => {
    const panX = makeMutable(0)
    const panY = makeMutable(0)
    const zoom = makeMutable(2)

    await renderWithProviders(
      <ZoomScrollbars
        panX={panX}
        panY={panY}
        zoom={zoom}
        zoomScale={2}
        topInset={40}
        bottomInset={24}
        contentWidth={CONTENT.width}
        contentHeight={CONTENT.height}
        viewportWidth={VIEWPORT.width}
        viewportHeight={VIEWPORT.height}
      />,
    )

    expect(screen.getByTestId('zoom-scrollbars')).toBeTruthy()
    expect(
      screen.getByTestId('zoom-scrollbar-vertical', { includeHiddenElements: true }),
    ).toBeTruthy()
    expect(
      screen.getByTestId('zoom-scrollbar-horizontal', { includeHiddenElements: true }),
    ).toBeTruthy()
  })

  // RNGH's touch slop is part of translationX/Y at activation, so the thumb
  // would teleport by it; activation on touch-down keeps the drag from zero.
  // The slop must also stay off the sampling surface: RNGH records the topmost
  // detector under the touch, so a cross-axis halo would swallow sampling
  // touches next to the bar. Only the bar's own length is extended.
  test('activates on touch-down with the slop along the bar only', async () => {
    await renderBars()

    expect(__gestureMock.pan(VERTICAL).minDistance).toBe(0)
    expect(__gestureMock.pan(HORIZONTAL).minDistance).toBe(0)
    expect(__gestureMock.pan(VERTICAL).hitSlop).toEqual({
      bottom: SLOP_ALONG_BAR,
      left: 0,
      right: 0,
      top: SLOP_ALONG_BAR,
    })
    expect(__gestureMock.pan(HORIZONTAL).hitSlop).toEqual({
      bottom: 0,
      left: SLOP_ALONG_BAR,
      right: SLOP_ALONG_BAR,
      top: 0,
    })
  })

  // The bars float over the image backdrop: light theme = white backdrop with
  // a dark ink track; dark theme = black backdrop with a light ink track. The
  // glass thumb takes the opposite tint from the shared recipe, so it always
  // reads against the track.
  test('flips the track with the theme while the thumb stays a glass surface', async () => {
    for (const [theme, isLight] of [
      [LightTheme, true],
      [DarkTheme, false],
    ] as const) {
      const { unmount } = await renderBars(2, { isLight, theme })

      const backgrounds =
        screen.root
          ?.queryAll(
            node => typeof StyleSheet.flatten(node.props.style)?.backgroundColor === 'string',
          )
          .map(node => StyleSheet.flatten(node.props.style).backgroundColor) ?? []
      expect(backgrounds).toContain(withAlpha(theme.text, 0.45))

      const glassLayers =
        screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []
      expect(glassLayers).toHaveLength(2)

      await unmount()
    }
  })
})
