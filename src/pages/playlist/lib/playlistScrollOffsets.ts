import { PLAYLIST_CONTENT_GAP } from './searchPillStretch'

/**
 * Anchor line just below the floating chrome: the native header (status bar +
 * header row, the tab bar's height on wide/TV) plus the shared content gap.
 * Both the list scroll-into-view and the focused-chrome scroll target this line.
 * @param nativeHeaderHeight - Native navigation header height; non-finite means unresolved.
 * @returns The anchor offset from the top of the screen.
 */
export const getPlaylistAnchorOffset = (nativeHeaderHeight: number): number =>
  (Number.isFinite(nativeHeaderHeight) ? nativeHeaderHeight : 0) + PLAYLIST_CONTENT_GAP

/**
 * Offset that brings the first track row to the anchor line below the chrome.
 * @param headerHeight - Measured height of the hero header wrapper.
 * @param nativeHeaderHeight - Native navigation header height.
 * @returns A non-negative scroll offset.
 */
export const getScrollToListOffset = (headerHeight: number, nativeHeaderHeight: number): number => {
  const safeHeaderHeight = Number.isFinite(headerHeight) ? headerHeight : 0

  return Math.max(safeHeaderHeight - getPlaylistAnchorOffset(nativeHeaderHeight), 0)
}

/**
 * Offset that reveals a focused page-chrome control under the floating chrome.
 * The control is only scrolled when its top currently sits above the anchor
 * line; a fully visible control returns `null` and leaves the list untouched.
 * @param params - Anchor line, control's content y and its current window y.
 * @param params.anchorOffset - The chrome anchor line in window coordinates.
 * @param params.contentY - Control top in the scroll content coordinates.
 * @param params.windowY - Control top in window coordinates.
 * @returns The scroll offset, or `null` when no scroll is needed.
 */
export const getChromeScrollTarget = ({
  anchorOffset,
  contentY,
  windowY,
}: {
  anchorOffset: number
  contentY: number
  windowY: number
}): null | number => {
  if (!Number.isFinite(anchorOffset) || !Number.isFinite(contentY) || !Number.isFinite(windowY))
    return null
  if (windowY >= anchorOffset) return null

  return Math.max(contentY - anchorOffset, 0)
}
