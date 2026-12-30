import { act, fireEvent, screen } from '@testing-library/react-native'
import { Dimensions, Platform, StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from 'shared/ui/focus-ring/FocusRing'
import { COLORS, LightTheme, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { LIST_ENTER_START } from '../../lib/getMorphPoses'
import {
  getWideQueuePanelTranslateX,
  getWideQueuePanelWidth,
} from '../../lib/wideFullscreenPlayerLayout'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { queuePagerPageAtom } from '../../model/queuePagerState'
import { BlurhashBackground } from '../ExpandablePlayer/BlurhashBackground'
import { PlaylistHistoryBand } from './PlaylistHistoryBand'
import { playlistInlineViewportOffset } from './PlaylistInlineView.styles'

jest.mock('../ExpandablePlayer/BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

const LIGHT_THEME_VALUE = {
  currentTheme: LightTheme,
  isLight: true,
  themeMode: 'light',
} as const

const INSETS = { left: 12, right: 0, top: 24 }
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
const CLEAR_ACCESSIBILITY_LABEL = 'Очистить историю'

const renderBand = async ({
  clearDisabled = false,
  isWide,
  morphProgress,
  showBackToQueue = true,
}: {
  clearDisabled?: boolean
  isWide?: boolean
  morphProgress?: SharedValue<number>
  showBackToQueue?: boolean
} = {}) => {
  const onBackToQueue = jest.fn()
  const onClear = jest.fn()

  const result = await renderWithProviders(
    <ThemeContext.Provider value={LIGHT_THEME_VALUE}>
      <PlaylistHistoryBand
        insets={INSETS}
        isWide={isWide}
        onClear={onClear}
        blurhash={BLURHASH}
        clearDisabled={clearDisabled}
        morphProgress={morphProgress}
        onBackToQueue={onBackToQueue}
        showBackToQueue={showBackToQueue}
      />
    </ThemeContext.Provider>,
  )

  return { ...result, onBackToQueue, onClear }
}

describe('<PlaylistHistoryBand>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    playerFocusRequestAtom(getSharedTestCtx(), null)
    queuePagerPageAtom(getSharedTestCtx(), 'queue')
  })

  test('keeps its band actions at least a 48 dp touch target', async () => {
    const { getByLabelText } = await renderBand()

    expect(StyleSheet.flatten(getByLabelText(CLEAR_ACCESSIBILITY_LABEL).props.style)).toEqual(
      expect.objectContaining({ justifyContent: 'center', minHeight: MIN_TOUCH_TARGET }),
    )
    expect(StyleSheet.flatten(getByLabelText('Вернуться к очереди').props.style)).toEqual(
      expect.objectContaining({ justifyContent: 'center', minHeight: MIN_TOUCH_TARGET }),
    )
  })

  test('consumes the back-to-queue focus request but leaves the history request', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      await renderBand({ showBackToQueue: true })
      await act(async () => {
        queuePagerPageAtom(ctx, 'history')
      })

      await act(async () => {
        playerFocusRequestAtom(ctx, 'backToQueue')
      })
      expect(ctx.get(playerFocusRequestAtom)).toBeNull()

      await act(async () => {
        playerFocusRequestAtom(ctx, 'openHistory')
      })
      expect(ctx.get(playerFocusRequestAtom)).toBe('openHistory')
    } finally {
      restorePlatform.restore()
    }
  })

  test('shows the bold white history title as a header', async () => {
    const { getByText } = await renderBand()

    const title = getByText('История')
    expect(title.props.accessibilityRole).toBe('header')
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({
      color: COLORS.white,
      fontWeight: 'bold',
    })
  })

  test('paints both band actions transparent with white text at rest', async () => {
    const { getByLabelText, getByText } = await renderBand()

    const clearButton = getByLabelText(CLEAR_ACCESSIBILITY_LABEL)
    const queueButton = getByLabelText('Вернуться к очереди')
    expect(StyleSheet.flatten(clearButton.props.style)).toMatchObject({
      backgroundColor: 'transparent',
    })
    expect(StyleSheet.flatten(queueButton.props.style)).toMatchObject({
      backgroundColor: 'transparent',
    })
    expect(StyleSheet.flatten(getByText('Очистить').props.style)).toMatchObject({
      color: COLORS.white,
    })
    expect(StyleSheet.flatten(getByText('Очередь').props.style)).toMatchObject({
      color: COLORS.white,
    })
  })

  test('keeps the focus ring distinct from the transparent resting fill', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      const { getByLabelText } = await renderBand()

      await fireEvent(getByLabelText(CLEAR_ACCESSIBILITY_LABEL), 'focus')

      const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
      expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
        borderWidth: 2,
        position: 'absolute',
      })
    } finally {
      restorePlatform.restore()
      await act(async () => {
        isKeyboardFocusAtom(getSharedTestCtx(), false)
      })
    }
  })

  test('offers the Очистить action when history has entries', async () => {
    const { getByText, onClear } = await renderBand()

    fireEvent.press(getByText('Очистить'))

    expect(onClear).toHaveBeenCalledTimes(1)
  })

  test('disables Очистить on an empty history without opening the dialog', async () => {
    const { getByLabelText, onClear } = await renderBand({ clearDisabled: true })

    const button = getByLabelText(CLEAR_ACCESSIBILITY_LABEL)
    expect(button.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }))
    fireEvent.press(button)
    expect(onClear).not.toHaveBeenCalled()
    expect(StyleSheet.flatten(button.props.style)?.opacity).toBe(0.4)
  })

  test('offers the queue return control when asked', async () => {
    const shown = await renderBand({ showBackToQueue: true })
    fireEvent.press(shown.getByText('Очередь'))
    expect(shown.onBackToQueue).toHaveBeenCalledTimes(1)
  })

  test('hides the queue return control when not offered', async () => {
    const hidden = await renderBand({ showBackToQueue: false })
    expect(hidden.queryByText('Очередь')).toBeNull()
  })

  test('paints the same backdrop copy as the queue band', async () => {
    await renderBand()

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        blurhash: BLURHASH,
        fallbackColor: LightTheme.surface,
      }),
    )
  })

  test('compensates the wide panel origin on the history band copy', async () => {
    interface CopyStyle {
      left?: number
      transform: Array<{ translateY: number }>
    }
    const copyWorklets: Array<() => CopyStyle> = []
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => CopyStyle) =>
        copyWorklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
    const midEnter = LIST_ENTER_START + (1 - LIST_ENTER_START) / 2
    const morphProgress = makeMutable(midEnter)
    const windowWidth = Dimensions.get('window').width
    const panelWidth = getWideQueuePanelWidth(windowWidth)

    try {
      await renderBand({ isWide: true, morphProgress })
      const copyStyle = copyWorklets[0]
      if (!copyStyle) throw new Error('the band copy style worklet was not registered')
      const offset = playlistInlineViewportOffset(INSETS, true)
      const midPanelX = windowWidth - panelWidth + getWideQueuePanelTranslateX(midEnter, panelWidth)

      expect(copyStyle().left).toBe(-(offset.left + midPanelX))
      // Wide keeps the enter pose identity: no narrow 24dp enterY leak.
      expect(copyStyle().transform).toEqual([{ translateY: 0 }])
    } finally {
      jest.restoreAllMocks()
    }
  })
})
