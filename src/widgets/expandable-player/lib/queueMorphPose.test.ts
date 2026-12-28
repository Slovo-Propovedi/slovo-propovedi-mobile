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
  getQueueLayerOffsetY,
  getQueueMorphWeight,
  getQueueMorphWindowProgress,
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

describe('queue morph flight window — parity and offsets', () => {
  test('normalizes progress into the shared artwork window', () => {
    expect(getQueueMorphWindowProgress(0)).toBe(0)
    expect(getQueueMorphWindowProgress(MORPH_ARTWORK_END / 2)).toBeCloseTo(0.5, 10)
    expect(getQueueMorphWindowProgress(MORPH_ARTWORK_END)).toBe(1)
    expect(getQueueMorphWindowProgress(1)).toBe(1)
  })

  test('attenuates the queue flight with the expand progress so a collapse chains cleanly', () => {
    expect(getQueueMorphWeight(0, 1)).toBe(0)
    expect(getQueueMorphWeight(MORPH_ARTWORK_END, 1)).toBe(1)
    expect(getQueueMorphWeight(MORPH_ARTWORK_END / 2, 1)).toBeCloseTo(0.5, 10)
    expect(getQueueMorphWeight(MORPH_ARTWORK_END, 0.5)).toBe(0.5)
    expect(getQueueMorphWeight(MORPH_ARTWORK_END, 0)).toBe(0)
  })

  test('combines the queue scroll and pager column offsets with the morph progress', () => {
    const PAGE = 500

    expect(getQueueLayerOffsetY(0, 0, PAGE, 0, 1)).toBe(0)
    expect(getQueueLayerOffsetY(0, 0, PAGE, 1, 1)).toBe(0)
    expect(getQueueLayerOffsetY(40, 0, PAGE, 1, 1)).toBe(-40)
    expect(getQueueLayerOffsetY(0, 0.5, PAGE, 1, 1)).toBe(250)
    expect(getQueueLayerOffsetY(40, 0.5, PAGE, 1, 1)).toBe(210)
    expect(getQueueLayerOffsetY(0, 1, PAGE, 1, 1)).toBe(PAGE)
  })

  test('scales both offsets with the queue progress and fades them out with the expand progress', () => {
    const PAGE = 500

    expect(getQueueLayerOffsetY(0, 1, PAGE, 0.5, 1)).toBe(PAGE / 2)
    expect(getQueueLayerOffsetY(0, 1, PAGE, 1, 0.5)).toBe(PAGE / 2)
    expect(getQueueLayerOffsetY(0, 1, PAGE, 1, 0)).toBe(0)
    expect(getQueueLayerOffsetY(100, 1, PAGE, 1, 0)).toBe(0)
  })
})
