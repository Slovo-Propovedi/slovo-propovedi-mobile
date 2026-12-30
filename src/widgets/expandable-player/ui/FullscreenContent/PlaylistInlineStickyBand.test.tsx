import { act, fireEvent, screen } from '@testing-library/react-native'
import { Dimensions, Platform, StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { COLORS, INDENTS, LightTheme, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { LIST_ENTER_START } from '../../lib/getMorphPoses'
import {
  getWideQueuePanelTranslateX,
  getWideQueuePanelWidth,
} from '../../lib/wideFullscreenPlayerLayout'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { BlurhashBackground } from '../ExpandablePlayer/BlurhashBackground'
import { PlayerTopGradient } from './PlayerTopGradient'
import { PLAYLIST_INLINE_STICKY_BAND_HEIGHT } from './PlaylistInlineHeader.styles'
import { PlaylistInlineStickyBand } from './PlaylistInlineStickyBand'
import {
  PLAYLIST_INLINE_COVER_BLOCK_HEIGHT,
  playlistInlineViewportOffset,
} from './PlaylistInlineView.styles'

jest.mock('../ExpandablePlayer/BlurhashBackground', () => ({
  BlurhashBackground: jest.fn(() => null),
}))

jest.mock('./PlayerTopGradient', () => ({
  PlayerTopGradient: jest.fn(() => null),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

const INSETS = { left: 12, right: 0, top: 24 }
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
const HISTORY_ENTRY_LABEL = 'Открыть историю прослушивания'
const COPY_WORKLET_MISSING = 'the band copy style worklet was not registered'
const WINDOW = Dimensions.get('window')

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const LIGHT_THEME_VALUE = {
  currentTheme: LightTheme,
  isLight: true,
  themeMode: 'light',
} as const

interface CopyStyle {
  left?: number
  transform: Array<{ translateY: number }>
}

const copyWorklets: Array<() => CopyStyle> = []

const renderBand = async (
  scrollY = 0,
  {
    isWide,
    morphProgress,
    onOpenHistory,
  }: { isWide?: boolean; morphProgress?: SharedValue<number>; onOpenHistory?: () => void } = {},
) => {
  const scrollYShared = makeMutable(scrollY)

  await renderWithProviders(
    <ThemeContext.Provider value={LIGHT_THEME_VALUE}>
      <PlaylistInlineStickyBand
        insets={INSETS}
        isWide={isWide}
        blurhash={BLURHASH}
        playlist={PLAYLIST}
        scrollY={scrollYShared}
        morphProgress={morphProgress}
        onOpenHistory={onOpenHistory}
      />
    </ThemeContext.Provider>,
  )

  return scrollYShared
}

const findCopyFrame = () => {
  const offset = playlistInlineViewportOffset(INSETS)

  return screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.top === -offset.top)[0]
}

describe('<PlaylistInlineStickyBand>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    playerFocusRequestAtom(getSharedTestCtx(), null)
    queuePagerProgressSv.value = 0
    queuePagerPageHeightSv.value = 0
    copyWorklets.length = 0
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => CopyStyle) =>
        copyWorklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps the history entry at least a 48 dp touch target', async () => {
    await renderBand(0, { onOpenHistory: jest.fn() })

    expect(StyleSheet.flatten(screen.getByLabelText(HISTORY_ENTRY_LABEL).props.style)).toEqual(
      expect.objectContaining({ justifyContent: 'center', minHeight: MIN_TOUCH_TARGET }),
    )
  })

  test('paints the history entry with a transparent resting fill and white text', async () => {
    await renderBand(0, { onOpenHistory: jest.fn() })

    const button = screen.getByLabelText(HISTORY_ENTRY_LABEL)
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({
      backgroundColor: 'transparent',
    })
    expect(StyleSheet.flatten(screen.getByText('История').props.style)).toMatchObject({
      color: COLORS.white,
    })
  })

  test('consumes the open-history focus request but leaves the queue request', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = getSharedTestCtx()
      await renderBand(0, { onOpenHistory: jest.fn() })

      await act(async () => {
        playerFocusRequestAtom(ctx, 'openHistory')
      })
      expect(ctx.get(playerFocusRequestAtom)).toBeNull()

      await act(async () => {
        playerFocusRequestAtom(ctx, 'backToQueue')
      })
      expect(ctx.get(playerFocusRequestAtom)).toBe('backToQueue')
    } finally {
      restorePlatform.restore()
    }
  })

  test('paints the same backdrop surface as the player, never a flat band fill', async () => {
    await renderBand()

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        blurhash: BLURHASH,
        fallbackColor: LightTheme.surface,
      }),
    )
  })

  test('paints no top gradient in the copy so the backdrop under the band is smooth', async () => {
    await renderBand()

    expect(jest.mocked(PlayerTopGradient)).not.toHaveBeenCalled()
  })

  test('frames the copy on the window so a pinned cell shows identical pixels', async () => {
    await renderBand()

    const offset = playlistInlineViewportOffset(INSETS)
    const frame = StyleSheet.flatten(findCopyFrame()?.props.style)

    expect(frame).toEqual(
      expect.objectContaining({
        height: WINDOW.height,
        left: -offset.left,
        top: -offset.top,
        width: WINDOW.width,
      }),
    )
  })

  test('clips the oversized copy to the band window', async () => {
    await renderBand()

    const copy = findCopyFrame()
    if (!copy) throw new Error('the band copy frame was not rendered')

    expect(StyleSheet.flatten(copy.parent?.props.style)).toEqual(
      expect.objectContaining({ bottom: 0, left: 0, overflow: 'hidden', right: 0, top: 0 }),
    )
  })

  test('carries an explicit zIndex so the pinned band paints above scrolling rows', async () => {
    await renderBand()

    // The native sticky wrapper draws in document order; the band's own cell
    // must declare its place above the rows instead of relying on that order.
    const bandCells = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.zIndex === 10,
    )

    expect(bandCells).toHaveLength(1)
  })

  test('sizes the pinned band from the two-line continuation header', async () => {
    await renderBand()

    const headerRow = screen.getByText('Продолжение').parent
    const rowStyle = StyleSheet.flatten(headerRow?.props.style)
    const titleStyle = StyleSheet.flatten(screen.getByText('Продолжение').props.style)
    const subtitleStyle = StyleSheet.flatten(screen.getByText(`Из: ${PLAYLIST.title}`).props.style)

    if (typeof rowStyle?.height !== 'number') throw new Error('header row height is not dp')
    if (typeof titleStyle?.lineHeight !== 'number') throw new Error('title line height is not dp')
    if (typeof subtitleStyle?.lineHeight !== 'number')
      throw new Error('subtitle line height is not dp')

    const contentHeight = titleStyle.lineHeight + subtitleStyle.lineHeight + (rowStyle.gap ?? 0)
    const renderedContentHeight =
      rowStyle.height - (rowStyle.paddingBottom ?? 0) - (rowStyle.marginBottom ?? 0)

    expect(renderedContentHeight).toBe(contentHeight)
    expect(rowStyle.height + (rowStyle.marginBottom ?? 0)).toBe(PLAYLIST_INLINE_STICKY_BAND_HEIGHT)
  })

  test('keeps the copy frame on the window at every scroll position', async () => {
    const scrollY = await renderBand(0)
    const copyStyle = copyWorklets[0]

    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    expect(copyStyle()).toEqual({
      transform: [{ translateY: -PLAYLIST_INLINE_COVER_BLOCK_HEIGHT }],
    })

    scrollY.value = PLAYLIST_INLINE_COVER_BLOCK_HEIGHT - 12
    expect(copyStyle()).toEqual({ transform: [{ translateY: -12 }] })

    scrollY.value = PLAYLIST_INLINE_COVER_BLOCK_HEIGHT - 1
    expect(copyStyle()).toEqual({ transform: [{ translateY: -1 }] })

    scrollY.value = PLAYLIST_INLINE_COVER_BLOCK_HEIGHT
    expect(copyStyle()).toEqual({ transform: [{ translateY: 0 }] })

    scrollY.value = PLAYLIST_INLINE_COVER_BLOCK_HEIGHT + 400
    expect(copyStyle()).toEqual({ transform: [{ translateY: 0 }] })
  })

  test('frames the wide panel copy on the compact gutter and pins at the list top', async () => {
    const scrollY = await renderBand(0, { isWide: true })
    const offset = playlistInlineViewportOffset(INSETS, true)
    const frame = StyleSheet.flatten(findCopyFrame()?.props.style)
    const panelWidth = getWideQueuePanelWidth(WINDOW.width)

    expect(offset.left).toBe(INDENTS.medium + INSETS.left)
    expect(frame).toEqual(expect.objectContaining({ left: -offset.left, top: -offset.top }))

    const copyStyle = copyWorklets[0]
    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    // The band cell lives in the right panel: the copy must subtract the
    // panel's window origin on top of the compact gutter.
    expect(copyStyle()).toEqual({
      left: -(offset.left + WINDOW.width - panelWidth),
      transform: [{ translateY: 0 }],
    })

    scrollY.value = 10
    expect(copyStyle()).toEqual({
      left: -(offset.left + WINDOW.width - panelWidth),
      transform: [{ translateY: 0 }],
    })
  })

  test('tracks the sliding wide panel origin and keeps the enter pose identity', async () => {
    const midEnter = LIST_ENTER_START + (1 - LIST_ENTER_START) / 2
    const morphProgress = makeMutable(midEnter)
    await renderBand(0, { isWide: true, morphProgress })
    const copyStyle = copyWorklets[0]
    const offset = playlistInlineViewportOffset(INSETS, true)
    const panelWidth = getWideQueuePanelWidth(WINDOW.width)

    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    const midPanelX = WINDOW.width - panelWidth + getWideQueuePanelTranslateX(midEnter, panelWidth)

    expect(copyStyle()).toEqual({
      left: -(offset.left + midPanelX),
      transform: [{ translateY: 0 }],
    })

    morphProgress.value = 1
    expect(copyStyle()).toEqual({
      left: -(offset.left + WINDOW.width - panelWidth),
      transform: [{ translateY: 0 }],
    })
  })

  test('offers no history entry on touch platforms', async () => {
    await renderBand()

    expect(screen.queryByLabelText(HISTORY_ENTRY_LABEL)).toBeNull()
  })

  test('offers the history entry on non-touch platforms', async () => {
    const onOpenHistory = jest.fn()
    await renderBand(0, { onOpenHistory })

    fireEvent.press(screen.getByLabelText(HISTORY_ENTRY_LABEL))

    expect(onOpenHistory).toHaveBeenCalledTimes(1)
  })

  test('paints the copy opaque with no alpha gate remnants', async () => {
    await renderBand(0)
    const copyStyle = copyWorklets[0]

    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    // Alignment is positional now, so the copy is always opaque: it can never
    // step to a misaligned solid slice on a stale scroll offset.
    expect(copyStyle()).not.toHaveProperty('opacity')
    expect(copyWorklets).toHaveLength(1)
    expect(StyleSheet.flatten(findCopyFrame()?.props.style).opacity).toBeUndefined()
  })

  test('cancels the band enter translate so the copy stays on the window during the morph', async () => {
    const morphProgress = makeMutable(0)
    await renderBand(0, { morphProgress })
    const copyStyle = copyWorklets[0]

    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    // At the queue-morph start the cell is translated 24 dp below its final
    // slot; the copy must subtract that offset too or the visible backdrop
    // slice trails the real window backdrop.
    expect(copyStyle()).toEqual({
      transform: [{ translateY: -PLAYLIST_INLINE_COVER_BLOCK_HEIGHT - 24 }],
    })

    morphProgress.value = 1
    expect(copyStyle()).toEqual({
      transform: [{ translateY: -PLAYLIST_INLINE_COVER_BLOCK_HEIGHT }],
    })
  })

  test('keeps the copy uncompensated under reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true)
    const morphProgress = makeMutable(0)
    await renderBand(0, { morphProgress })
    const copyStyle = copyWorklets[0]

    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    expect(copyStyle()).toEqual({
      transform: [{ translateY: -PLAYLIST_INLINE_COVER_BLOCK_HEIGHT }],
    })
  })

  test('cancels the pager column travel so the copy stays on the window while the queue page slides', async () => {
    queuePagerPageHeightSv.value = 480
    queuePagerProgressSv.value = 0.5
    const morphProgress = makeMutable(1)
    await renderBand(0, { morphProgress })
    const copyStyle = copyWorklets[0]

    if (!copyStyle) throw new Error(COPY_WORKLET_MISSING)

    expect(copyStyle()).toEqual({
      transform: [{ translateY: -PLAYLIST_INLINE_COVER_BLOCK_HEIGHT - 240 }],
    })

    queuePagerProgressSv.value = 1
    expect(copyStyle()).toEqual({
      transform: [{ translateY: -PLAYLIST_INLINE_COVER_BLOCK_HEIGHT - 480 }],
    })
  })
})
