import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import {
  ARROW_HINT_ATTRIBUTE,
  ARROW_HINT_CONTENT_ATTRIBUTE,
  type ArrowHintGroup,
  resolveArrowHintOwner,
} from '../../lib/arrow-group/arrowHint'
import { queryDomNodes } from '../../lib/arrow-group/domQuery'
import { type DomRectBox, readDomRect } from '../../lib/dom/readDomRect'

export interface ArrowHintTarget {
  group: ArrowHintGroup
  /** Left edge the chip aligns to: the group's inner content box, else the container. */
  left: number
  /** Top of the mini-player pill when rendered: the compact tab-bar chip anchors above it. */
  pillTop: null | number
  rect: DomRectBox
}

// The group container can span the viewport (tab bar), while its content island
// holds the actual controls: the chip aligns to that inner box when marked.
const readContentNode = (container: unknown, group: ArrowHintGroup): unknown => {
  if (typeof container !== 'object' || container === null) return null
  const query = Reflect.get(container, 'querySelector')
  if (typeof query !== 'function') return null

  return query.call(container, `[${ARROW_HINT_CONTENT_ATTRIBUTE}="${group}"]`)
}

const readPillTop = (): null | number => {
  if (typeof document === 'undefined') return null
  const query = Reflect.get(document, 'querySelector')
  if (typeof query !== 'function') return null
  const pill = query.call(document, `[${ARROW_HINT_ATTRIBUTE}="pill"]`)
  const rect = readDomRect(pill)

  return rect === null ? null : rect.top
}

const readArrowHintTarget = (): ArrowHintTarget | null => {
  if (typeof document === 'undefined') return null
  const active = Reflect.get(document, 'activeElement')
  const owner = resolveArrowHintOwner(active)
  if (owner === null) return null
  // Both chips anchor to their group container, not to the focused button: the
  // container rect stays put while arrows rove between its buttons.
  const rect = readDomRect(owner.container)
  if (rect === null) return null
  // A single-member group has no arrows to hint at.
  if (queryDomNodes(owner.container).length < 2) return null
  const content = readContentNode(owner.container, owner.group)
  const contentRect = content === null ? null : readDomRect(content)

  return {
    group: owner.group,
    left: (contentRect ?? rect).left,
    pillTop: owner.group === 'tabbar' ? readPillTop() : null,
    rect,
  }
}

const isSameTarget = (left: ArrowHintTarget | null, right: ArrowHintTarget | null): boolean => {
  if (left === right) return true
  if (left === null || right === null) return false

  return (
    left.group === right.group &&
    left.left === right.left &&
    left.pillTop === right.pillTop &&
    left.rect.height === right.rect.height &&
    left.rect.left === right.rect.left &&
    left.rect.top === right.rect.top &&
    left.rect.width === right.rect.width
  )
}

/**
 * Tracks the focused member of an arrow-driven group on web and its viewport
 * anchor rect. Subscribes to document focus events (so the chip follows focus
 * across members), pointerdown (immediate hide), scroll and resize (rect
 * follows the anchor, coalesced into one measure per animation frame). Off web
 * it stays null.
 * @returns The owning group, chip left edge and rect, or null outside a member.
 */
export const useArrowHintTarget = (): ArrowHintTarget | null => {
  const [target, setTarget] = useState<ArrowHintTarget | null>(null)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return
    const update = () => {
      const next = readArrowHintTarget()
      setTarget(previous => (isSameTarget(previous, next) ? previous : next))
    }
    const hide = () => setTarget(null)
    let frame: null | number = null
    const scheduleUpdate = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        update()
      })
    }

    update()
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    document.addEventListener('pointerdown', hide, true)
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', scheduleUpdate, true)
      window.addEventListener('resize', scheduleUpdate)
    }

    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
      document.removeEventListener('pointerdown', hide, true)
      if (typeof window !== 'undefined') {
        window.removeEventListener('scroll', scheduleUpdate, true)
        window.removeEventListener('resize', scheduleUpdate)
      }
    }
  }, [])

  return target
}
