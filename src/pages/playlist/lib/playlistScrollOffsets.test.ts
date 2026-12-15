import {
  getChromeScrollTarget,
  getPlaylistAnchorOffset,
  getScrollToListOffset,
} from './playlistScrollOffsets'
import { PLAYLIST_CONTENT_GAP } from './searchPillStretch'

const NATIVE_HEADER_HEIGHT = 90
const ANCHOR_OFFSET = NATIVE_HEADER_HEIGHT + PLAYLIST_CONTENT_GAP

describe('playlist scroll offsets', () => {
  test('anchors below the floating chrome from the native header plus content gap', () => {
    expect(getPlaylistAnchorOffset(NATIVE_HEADER_HEIGHT)).toBe(ANCHOR_OFFSET)
    expect(getPlaylistAnchorOffset(Number.NaN)).toBe(PLAYLIST_CONTENT_GAP)
  })

  test('scrolls the list so its first row sits on the anchor line', () => {
    expect(getScrollToListOffset(640, NATIVE_HEADER_HEIGHT)).toBe(640 - ANCHOR_OFFSET)
    expect(getScrollToListOffset(10, NATIVE_HEADER_HEIGHT)).toBe(0)
    expect(getScrollToListOffset(640, Number.NaN)).toBe(640 - PLAYLIST_CONTENT_GAP)
  })

  test('scrolls a chrome target hidden under the tab bar to the anchor line', () => {
    expect(
      getChromeScrollTarget({
        anchorOffset: ANCHOR_OFFSET,
        contentY: 800,
        windowY: 40,
      }),
    ).toBe(800 - ANCHOR_OFFSET)
  })

  test('does not scroll when the chrome target is already fully visible', () => {
    expect(
      getChromeScrollTarget({
        anchorOffset: ANCHOR_OFFSET,
        contentY: 800,
        windowY: ANCHOR_OFFSET,
      }),
    ).toBeNull()
    expect(
      getChromeScrollTarget({
        anchorOffset: ANCHOR_OFFSET,
        contentY: 800,
        windowY: 300,
      }),
    ).toBeNull()
  })

  test('clamps the chrome target to the page top', () => {
    expect(
      getChromeScrollTarget({
        anchorOffset: ANCHOR_OFFSET,
        contentY: 40,
        windowY: -10,
      }),
    ).toBe(0)
  })

  test('ignores non-finite measurements', () => {
    expect(
      getChromeScrollTarget({
        anchorOffset: ANCHOR_OFFSET,
        contentY: Number.NaN,
        windowY: 40,
      }),
    ).toBeNull()
    expect(
      getChromeScrollTarget({
        anchorOffset: ANCHOR_OFFSET,
        contentY: 800,
        windowY: Number.NaN,
      }),
    ).toBeNull()
  })
})
