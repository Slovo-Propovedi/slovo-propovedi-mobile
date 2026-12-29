import {
  ARROW_HINT_ATTRIBUTE,
  ARROW_HINT_CONTENT_ATTRIBUTE,
  type ArrowHintGroup,
  resolveArrowHintOwner,
} from '../../lib/arrow-group/arrowHint'
import { queryArrowGroupMembers } from '../../lib/arrow-group/domArrowGroupMembers'
import { DEFAULT_DOM_FOCUSABLE_SELECTOR } from '../../lib/arrow-group/domQuery'
import { type DomRectBox, readDomRect } from '../../lib/dom/readDomRect'
import {
  FULLSCREEN_PLAYER_ATTRIBUTE,
  FULLSCREEN_PLAYER_SELECTOR,
} from '../../lib/tab-cycle/webTabCycle.markers'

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

const isFullscreenPlayerOpen = (): boolean => {
  if (typeof document === 'undefined') return false
  const query = Reflect.get(document, 'querySelector')
  if (typeof query !== 'function') return false

  return query.call(document, FULLSCREEN_PLAYER_SELECTOR) !== null
}

/**
 * Resolves the focused arrow-group member and its chip anchor rect, or null
 * outside a group or while the fullscreen player surface covers the page.
 * @returns The owning group, chip left edge and rect, or null.
 */
export const readArrowHintTarget = (): ArrowHintTarget | null => {
  if (typeof document === 'undefined') return null
  // The fullscreen player covers the page: its surface owns the only chip, so
  // every page-level arrow-group chip stays hidden while the marker is present.
  if (isFullscreenPlayerOpen()) return null
  const active = Reflect.get(document, 'activeElement')
  const owner = resolveArrowHintOwner(active)
  if (owner === null) return null
  // Both chips anchor to their group container, not to the focused button: the
  // container rect stays put while arrows rove between its buttons.
  const rect = readDomRect(owner.container)
  if (rect === null) return null
  // A single-member group has no arrows to hint at.
  const members = queryArrowGroupMembers(
    owner.container,
    DEFAULT_DOM_FOCUSABLE_SELECTOR,
    owner.group,
  )
  if (members.length < 2) return null
  const content = readContentNode(owner.container, owner.group)
  const contentRect = content === null ? null : readDomRect(content)

  return {
    group: owner.group,
    left: (contentRect ?? rect).left,
    pillTop: owner.group === 'tabbar' ? readPillTop() : null,
    rect,
  }
}

/**
 * Whether two resolved targets describe the same chip anchor.
 * @param left - Previously rendered target.
 * @param right - Freshly resolved target.
 * @returns True when every chip position input is unchanged.
 */
export const isSameTarget = (
  left: ArrowHintTarget | null,
  right: ArrowHintTarget | null,
): boolean => {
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
 * Subscribes to the fullscreen player marker appearing or disappearing, so
 * page chips hide and return without waiting for a focus event.
 * @param onChange - Callback to re-evaluate the target on marker changes.
 * @returns Unsubscribe cleanup.
 */
export const observeFullscreenPlayer = (onChange: () => void): (() => void) => {
  if (typeof MutationObserver !== 'function' || typeof document === 'undefined') return () => {}
  const root = document.documentElement
  if (!root) return () => {}
  const observer = new MutationObserver(onChange)
  observer.observe(root, {
    attributeFilter: [FULLSCREEN_PLAYER_ATTRIBUTE],
    attributes: true,
    subtree: true,
  })

  return () => observer.disconnect()
}
