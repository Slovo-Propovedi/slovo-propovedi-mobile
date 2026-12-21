import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { ARROW_HINT_ATTRIBUTE } from '../../lib/arrow-group/arrowHint'
import { readDomRect } from '../../lib/dom/readDomRect'
import { FULLSCREEN_PLAYER_SELECTOR } from '../../lib/tab-cycle/webTabCycle.markers'

// Gap between the clamped chip and the clamp edge (tab bar bottom / player top).
const CLAMP_GAP = 10
const TABBAR_SELECTOR = `[${ARROW_HINT_ATTRIBUTE}="tabbar"]`

export type HintChipClampTarget = 'player' | 'tabbar'

interface ReadonlyRef {
  readonly current: unknown
}

const queryDocument = (selector: string): unknown => {
  if (typeof document === 'undefined') return null
  const query = Reflect.get(document, 'querySelector')
  if (typeof query !== 'function') return null

  return query.call(document, selector)
}

const readViewportHeight = (): null | number => {
  if (typeof window === 'undefined') return null
  const height = Reflect.get(window, 'innerHeight')

  return typeof height === 'number' && Number.isFinite(height) && height > 0 ? height : null
}

const readWrapperTop = (layer: unknown): null | number => {
  if (typeof layer !== 'object' || layer === null) return null
  const parent = Reflect.get(layer, 'parentElement') ?? Reflect.get(layer, 'offsetParent')
  const rect = readDomRect(parent)

  return rect === null ? null : rect.top
}

// A top tab bar defines the pinned line just below its bottom edge. A bottom
// tab bar (compact layout) does not occupy the top, so the chip pins near the
// viewport top instead of jumping behind the bottom bar.
const readClampLine = (target: HintChipClampTarget): number => {
  if (target === 'player') {
    const rect = readDomRect(queryDocument(FULLSCREEN_PLAYER_SELECTOR))

    return rect === null ? CLAMP_GAP : Math.max(rect.top, 0) + CLAMP_GAP
  }

  const rect = readDomRect(queryDocument(TABBAR_SELECTOR))
  if (rect === null) return CLAMP_GAP
  const viewportHeight = readViewportHeight()
  const isTopTabbar = viewportHeight === null || rect.top + rect.height <= viewportHeight / 2

  return isTopTabbar ? Math.max(rect.top, 0) + rect.height + CLAMP_GAP : CLAMP_GAP
}

/**
 * Sticky vertical offset of a region hint chip on web: keeps the chip at its
 * anchored position while the anchor is on screen, and clamps it just below
 * the top tab bar (or inside the fullscreen player surface when the player
 * covers the page) once scrolling pushes the anchor out of view. Recomputes on
 * scroll and resize; returns 0 off web and on native.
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
    const update = () => {
      const wrapperTop = readWrapperTop(layerRef.current)
      if (wrapperTop === null) return
      const nextOffset = Math.max(0, readClampLine(clampTarget) - (wrapperTop + anchoredTop))
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- measure and clamp the sticky chip after mount
      setOffset(previous => (Math.abs(previous - nextOffset) < 0.01 ? previous : nextOffset))
    }

    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)

    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [anchoredTop, clampTarget, layerRef])

  return offset
}
