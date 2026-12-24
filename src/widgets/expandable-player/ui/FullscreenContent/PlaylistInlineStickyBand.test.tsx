import { screen } from '@testing-library/react-native'
import { Dimensions, StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { BlurhashBackground } from '../ExpandablePlayer/BlurhashBackground'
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
  PlayerTopGradient: () => null,
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

const INSETS = { left: 12, right: 0, top: 24 }
const BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj'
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

interface OpacityStyle {
  opacity: number
}

const opacityWorklets: Array<() => OpacityStyle> = []

const renderBand = async (scrollY = 0) => {
  const scrollYShared = makeMutable(scrollY)

  await renderWithProviders(
    <ThemeContext.Provider value={LIGHT_THEME_VALUE}>
      <PlaylistInlineStickyBand
        insets={INSETS}
        blurhash={BLURHASH}
        playlist={PLAYLIST}
        scrollY={scrollYShared}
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
    opacityWorklets.length = 0
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => OpacityStyle) =>
        opacityWorklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('paints the same backdrop surface as the player, never a flat band fill', async () => {
    await renderBand()

    expect(jest.mocked(BlurhashBackground).mock.calls[0]?.[0]).toEqual({
      blurhash: BLURHASH,
      fallbackColor: LightTheme.surface,
    })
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

  test('keeps the copy invisible in flow and opaque once the header pins', async () => {
    const scrollY = await renderBand(0)
    const opacity = opacityWorklets[0]

    if (!opacity) throw new Error('the band copy opacity worklet was not registered')

    expect(opacity()).toEqual({ opacity: 0 })

    // The copy is shifted off the real backdrop until the cell pins: any alpha
    // ahead of the pin (a pre-pin ramp) paints a misaligned slice and, on the
    // surface fallback, a solid slab behind the header.
    scrollY.value = PLAYLIST_INLINE_COVER_BLOCK_HEIGHT - 1
    expect(opacity()).toEqual({ opacity: 0 })

    scrollY.value = PLAYLIST_INLINE_COVER_BLOCK_HEIGHT
    expect(opacity()).toEqual({ opacity: 1 })
  })
})
