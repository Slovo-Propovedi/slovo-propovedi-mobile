import { makeMutable } from 'react-native-reanimated'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { type ExpandFlightGeometry } from '../model/expandFlightContext'
import { headerControlTop } from '../ui/FullscreenContent/expandedControlsStyles'
import { FAVORITE_CLUSTER_WIDTH } from '../ui/FullscreenContent/favoriteButtonStyles'
import { playerLateralGutterEdge } from '../ui/FullscreenContent/playerLateralGutter'
import { PLAYLIST_COMPACT_COVER_SIZE } from '../ui/FullscreenContent/PlaylistInlineView.styles'
import { getFullscreenMiddleArea } from '../ui/FullscreenContent/useFullscreenCollapseStyles'
import { MORPH_ARTWORK_END } from './getMorphPoses'
import { getFullscreenFavoritesRect, getQueueCompactSlots } from './queueMorphGeometry'
import {
  getQueueFavoritesSlot,
  getQueueMorphWindowProgress,
  getQueueSquareFlight,
  getQueueTitleSlot,
} from './queueMorphPose'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from './trackTextMetrics'

const makeGeometry = (overrides: Partial<ExpandFlightGeometry> = {}): ExpandFlightGeometry => ({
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
  ...overrides,
})

const TITLE_RATIO = FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE

describe('getQueueCompactSlots — rest slots from queue layout constants', () => {
  test('compact cover, title and favorites match the queue compact row layout', () => {
    const geometry = makeGeometry()
    const slots = getQueueCompactSlots(geometry)
    const gutter = playerLateralGutterEdge(0)
    const rowTop = headerControlTop(0) + MIN_TOUCH_TARGET + INDENTS.low
    const rowWidth = 400 - gutter * 2
    const fullTitleHeight = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, 1)

    expect(slots.clipTop).toBe(rowTop)
    expect(slots.cover).toEqual({
      left: gutter,
      size: PLAYLIST_COMPACT_COVER_SIZE,
      top: rowTop,
    })
    expect(slots.title).toEqual({
      height: fullTitleHeight * TITLE_RATIO,
      left: gutter + PLAYLIST_COMPACT_COVER_SIZE + INDENTS.middle,
      top: rowTop + (PLAYLIST_COMPACT_COVER_SIZE - fullTitleHeight * TITLE_RATIO) / 2,
      width: rowWidth - PLAYLIST_COMPACT_COVER_SIZE - INDENTS.middle - FAVORITE_CLUSTER_WIDTH,
    })
    expect(slots.favorites).toEqual({
      height: MIN_TOUCH_TARGET,
      left: gutter + rowWidth - FAVORITE_CLUSTER_WIDTH,
      top: rowTop + (PLAYLIST_COMPACT_COVER_SIZE - MIN_TOUCH_TARGET) / 2,
      width: FAVORITE_CLUSTER_WIDTH,
    })
  })

  test('follows insets and font scale', () => {
    const geometry = makeGeometry({
      fontScaleShared: makeMutable(1.2),
      leftInsetShared: makeMutable(10),
      rightInsetShared: makeMutable(20),
      topInsetShared: makeMutable(30),
    })
    const slots = getQueueCompactSlots(geometry)
    const rowTop = headerControlTop(30) + MIN_TOUCH_TARGET + INDENTS.low

    expect(slots.clipTop).toBe(rowTop)
    expect(slots.cover.left).toBe(playerLateralGutterEdge(10))
    expect(slots.cover.top).toBe(rowTop)
    expect(slots.title.height).toBeCloseTo(
      getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, 1.2) * TITLE_RATIO,
      10,
    )
    expect(slots.favorites.left).toBe(
      playerLateralGutterEdge(10) +
        (400 - playerLateralGutterEdge(10) - playerLateralGutterEdge(20)) -
        FAVORITE_CLUSTER_WIDTH,
    )
  })
})

describe('getFullscreenFavoritesRect — TrackInfoRow favorites slot', () => {
  test('sits at the right edge of the title row, vertically centred in it', () => {
    const rect = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    const titleHeight = getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, 1)
    const middleAreaHeight = getFullscreenMiddleArea({ height: 800, width: 400 }, 20, 1).height
    const gutter = playerLateralGutterEdge(0)
    const rowWidth = 400 - gutter * 2
    const rowTop = middleAreaHeight

    expect(rect.left).toBe(gutter + rowWidth - FAVORITE_CLUSTER_WIDTH)
    expect(rect.top).toBe(rowTop + (Math.max(titleHeight, MIN_TOUCH_TARGET) - MIN_TOUCH_TARGET) / 2)
    expect(rect.width).toBe(FAVORITE_CLUSTER_WIDTH)
    expect(rect.height).toBe(MIN_TOUCH_TARGET)
  })
})

describe('queue morph flight window — parity with the artwork window', () => {
  const FULL = { left: 40, size: 320, top: 140 }
  const COMPACT = { left: 32, size: 80, top: 64 }
  const FULL_TITLE = { height: 59.6, left: 32, top: 400, width: 278 }
  const COMPACT_TITLE = { height: 44.7, left: 124, top: 81.65, width: 154 }
  const FULL_FAVORITES = { height: 48, left: 310, top: 405.8, width: 90 }
  const COMPACT_FAVORITES = { height: 48, left: 278, top: 80, width: 90 }

  test('normalizes progress into the shared artwork window', () => {
    expect(getQueueMorphWindowProgress(0)).toBe(0)
    expect(getQueueMorphWindowProgress(MORPH_ARTWORK_END / 2)).toBeCloseTo(0.5, 10)
    expect(getQueueMorphWindowProgress(MORPH_ARTWORK_END)).toBe(1)
    expect(getQueueMorphWindowProgress(1)).toBe(1)
  })

  test('cover, title and favorites land on their compact slots at MORPH_ARTWORK_END', () => {
    expect(getQueueSquareFlight(FULL, COMPACT, MORPH_ARTWORK_END, 0)).toEqual(COMPACT)
    expect(getQueueTitleSlot(FULL_TITLE, COMPACT_TITLE, MORPH_ARTWORK_END, 0).rect).toEqual(
      COMPACT_TITLE,
    )
    expect(getQueueFavoritesSlot(FULL_FAVORITES, COMPACT_FAVORITES, MORPH_ARTWORK_END, 0)).toEqual(
      COMPACT_FAVORITES,
    )
  })

  test('starts exactly on the fullscreen slots and stays there until the morph starts', () => {
    expect(getQueueSquareFlight(FULL, COMPACT, 0, 0)).toEqual(FULL)
    expect(getQueueTitleSlot(FULL_TITLE, COMPACT_TITLE, 0, 0)).toEqual({
      glyphScale: 1,
      rect: FULL_TITLE,
    })
    expect(getQueueFavoritesSlot(FULL_FAVORITES, COMPACT_FAVORITES, 0, 0)).toEqual(FULL_FAVORITES)
  })

  test('all three elements are at the same fraction of their travel at every sample', () => {
    const fraction = (from: number, to: number, value: number) => (value - from) / (to - from)

    for (const progress of [0.1, 0.2, 0.35, 0.5, 0.6, MORPH_ARTWORK_END]) {
      const cover = getQueueSquareFlight(FULL, COMPACT, progress, 0)
      const title = getQueueTitleSlot(FULL_TITLE, COMPACT_TITLE, progress, 0)
      const favorites = getQueueFavoritesSlot(FULL_FAVORITES, COMPACT_FAVORITES, progress, 0)

      expect(fraction(FULL.left, COMPACT.left, cover.left)).toBeCloseTo(
        getQueueMorphWindowProgress(progress),
        10,
      )
      expect(fraction(FULL_TITLE.width, COMPACT_TITLE.width, title.rect.width)).toBeCloseTo(
        getQueueMorphWindowProgress(progress),
        10,
      )
      expect(fraction(FULL_FAVORITES.top, COMPACT_FAVORITES.top, favorites.top)).toBeCloseTo(
        getQueueMorphWindowProgress(progress),
        10,
      )
    }
  })

  test('title glyphs scale uniformly from fullscreen to the compact font size', () => {
    const half = getQueueTitleSlot(FULL_TITLE, COMPACT_TITLE, MORPH_ARTWORK_END / 2, 0)

    expect(half.glyphScale).toBeCloseTo((1 + TITLE_RATIO) / 2, 10)
    expect(
      getQueueTitleSlot(FULL_TITLE, COMPACT_TITLE, MORPH_ARTWORK_END, 0).glyphScale,
    ).toBeCloseTo(TITLE_RATIO, 10)
  })

  test('a scrolled queue shifts the landed slots upward with the list offset', () => {
    const scrollY = 40

    expect(getQueueSquareFlight(FULL, COMPACT, 1, scrollY)).toEqual({
      ...COMPACT,
      top: COMPACT.top - scrollY,
    })
    expect(getQueueTitleSlot(FULL_TITLE, COMPACT_TITLE, 1, scrollY).rect.top).toBe(
      COMPACT_TITLE.top - scrollY,
    )
    expect(getQueueFavoritesSlot(FULL_FAVORITES, COMPACT_FAVORITES, 1, scrollY).top).toBe(
      COMPACT_FAVORITES.top - scrollY,
    )
    // The offset follows the queue progress: the cover rest pays nothing.
    const window = 0.5 / MORPH_ARTWORK_END
    expect(getQueueSquareFlight(FULL, COMPACT, 0.5, scrollY).top).toBeCloseTo(
      FULL.top + (COMPACT.top - FULL.top) * window - scrollY * 0.5,
      10,
    )
  })
})
