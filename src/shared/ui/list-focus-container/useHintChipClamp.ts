import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import {
  type ClampLineCache,
  type HintChipClampTarget,
  isScrollInsideWrapper,
  readClampLine,
  readWrapperTop,
} from './hintChipClampDom'
import { type HeaderLineCache, readHeaderLine } from './hintChipHeaderDom'

interface ReadonlyRef {
  readonly current: unknown
}

/**
 * Sticky vertical offset of a region hint chip on web: keeps the chip at its
 * anchored position while the anchor is on screen, and clamps it just below
 * the top tab bar (or inside the fullscreen player surface when the player
 * covers the page) once scrolling pushes the anchor out of view. In the compact
 * layout, where the chip pins at the viewport top, the page header block keeps
 * it below the header bottom while the header is visible in the viewport.
 * Scroll and resize events are coalesced into one measure per animation frame,
 * inner scroller events are ignored, and the clamp edge is cached between
 * frames while the scrolling header rect is read on every measure, so the
 * roving keydown path never triggers synchronous layout reads. Returns 0 off
 * web and on native.
 * @param params - Chip state and the layer node resolving the wrapper origin.
 * @param params.anchoredTop - Anchored chip top relative to the wrapper box.
 * @param params.clampTarget - Clamp edge: the page tab bar or the player surface.
 * @param params.layerRef - Ref of the absolutely positioned chip layer node.
 * @returns Extra offset added to the chip's anchored top.
 */
export const useHintChipClamp = ({
  anchoredTop,
  clampTarget,
  layerRef,
}: {
  anchoredTop: number
  clampTarget: HintChipClampTarget
  layerRef: ReadonlyRef
}): number => {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined')
      return
    let frame: null | number = null
    const cache: ClampLineCache = { line: null, node: null }
    const headerCache: HeaderLineCache = { nodes: null }
    const measure = () => {
      frame = null
      const wrapperTop = readWrapperTop(layerRef.current)
      if (wrapperTop === null) return
      const clamp = readClampLine(clampTarget, cache)
      const headerLine = clamp.isViewportTop ? readHeaderLine(headerCache) : null
      const clampLine = headerLine === null ? clamp.line : Math.max(clamp.line, headerLine)
      const nextOffset = Math.max(0, clampLine - (wrapperTop + anchoredTop))
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- measure and clamp the sticky chip after mount
      setOffset(previous => (Math.abs(previous - nextOffset) < 0.01 ? previous : nextOffset))
    }
    const scheduleMeasure = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(measure)
    }
    const handleScroll = (event: unknown) => {
      if (isScrollInsideWrapper(event, layerRef.current)) return
      scheduleMeasure()
    }
    const handleResize = () => {
      cache.line = null
      cache.node = null
      headerCache.nodes = null
      scheduleMeasure()
    }

    measure()
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleResize)

    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [anchoredTop, clampTarget, layerRef])

  return offset
}
