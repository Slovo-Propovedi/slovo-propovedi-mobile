import { type ElementType } from 'react'
import { findNodeHandle } from 'react-native'
import { isScrollbarTintAvailable, setVerticalScrollThumbColor } from 'scrollbar-tint'

// Android `Color.WHITE` as a signed 32-bit ARGB int (0xFFFFFFFF): the Kotlin
// bridge takes a Kotlin Int, where 4294967295 would overflow.
export const SCROLLBAR_THUMB_WHITE = -1

type NodeHandleArg = NonNullable<Parameters<typeof findNodeHandle>[0]>

interface ScrollableNode {
  getNativeScrollRef?: () => unknown
}

const isScrollableNode = (value: unknown): value is ScrollableNode =>
  typeof value === 'object' && value !== null && 'getNativeScrollRef' in value

const isNodeHandleArg = (value: unknown): value is NodeHandleArg =>
  typeof value === 'number' || (typeof value === 'object' && value !== null)

// A FlatList ref unwraps to its inner ScrollView, which unwraps to the native
// host view; a plain ScrollView ref or an already-native node stops the walk.
// An explicit `null` inner ref means the view is not mounted yet; an absent
// native-ref method (some platform/test wrappers) leaves the node itself.
const unwrapScrollableNode = (node: unknown): unknown => {
  let current = node

  while (isScrollableNode(current)) {
    const next = current.getNativeScrollRef?.()
    if (next === null) return null
    if (next === undefined || next === current) break
    current = next
  }

  return current
}

const resolveViewTag = (node: unknown): null | number => {
  const scrollable = unwrapScrollableNode(node)
  if (scrollable === null || scrollable === undefined) return null
  if (!isNodeHandleArg(scrollable)) return null

  return findNodeHandle<ElementType>(scrollable) ?? null
}

/**
 * Tints the vertical scrollbar thumb of the given native scroll view, or
 * restores the original thumb when `color` is `null`. Android-only: on web
 * there is no native tag to hand over (the theme's CSS scrollbar stays), and
 * the native module wrapper itself no-ops on iOS and older binaries.
 * @param node - FlatList/ScrollView ref node or native host view.
 * @param color - Signed ARGB int, or `null` to restore the system thumb.
 */
export const applyScrollThumbColor = (node: unknown, color: null | number) => {
  // The bridge is absent on iOS and web (and old Android binaries): bail before
  // findNodeHandle, which throws on react-native-web.
  if (!isScrollbarTintAvailable()) return

  const viewTag = resolveViewTag(node)
  if (viewTag === null) return

  setVerticalScrollThumbColor(viewTag, color)
}
