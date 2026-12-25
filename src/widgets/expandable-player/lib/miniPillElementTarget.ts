import { type Ref } from 'react'
import { type FocusEvent, type ViewInstance } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'

/** Non-touch platforms keep the island out of the native focus chain. */
export const NON_TOUCH_PILL_HOST_TARGET = {
  focusable: false,
  hasTVPreferredFocus: false,
  nextFocusUp: undefined,
  onBlur: undefined,
  onFocus: undefined,
}

interface MiniPillElementTargetInput {
  elementCount: number
  focusRequest: null | number
  gateActive: boolean
  getElementRef: (index: number) => Ref<ViewInstance>
  hostTag: number | undefined
  index: number
  isCovered: boolean
  isEntered: boolean
  isNonTouch: boolean
  tags: ReadonlyMap<number, number>
  trackFocusedOrdinal: (index: number) => void
  upTarget: number | undefined
}

/**
 * Tracks one pill button's ref: native focus tags for the roving chain, and on
 * non-touch platforms the first button also takes the `miniPill` chain slot
 * (the island itself is not a focus target there).
 * @param input - Element index, mounted node and gate callbacks.
 * @param input.elementIndex - Flat roving index of the button.
 * @param input.isNonTouch - Whether the platform has no touch-primary input.
 * @param input.node - Mounted node, or null on unmount.
 * @param input.registerHostTarget - Chain slot registration for the first button.
 * @param input.trackNode - Native focus tag tracker.
 */
export const bindMiniPillElementNode = ({
  elementIndex,
  isNonTouch,
  node,
  registerHostTarget,
  trackNode,
}: {
  elementIndex: number
  isNonTouch: boolean
  node: null | ViewInstance
  registerHostTarget: (node: null | ViewInstance) => void
  trackNode: (elementIndex: number, node: null | ViewInstance) => void
}): void => {
  trackNode(elementIndex, node)
  if (isNonTouch && elementIndex === 0) registerHostTarget(node)
}

/**
 * Builds one mini-pill button's native D-pad target. On touch platforms the
 * buttons are gated by entry and Up returns to the pill host; on non-touch
 * platforms they are always focusable and Up leads to the page above. A covered
 * pill (under the fullscreen sheet) leaves the native focus chain entirely.
 * @param input - Current gate state and the button's roving index.
 * @param input.elementCount - Roving control count of the active pill layout.
 * @param input.focusRequest - One-shot focus request index, if any.
 * @param input.gateActive - Whether the D-pad gate is active on this platform.
 * @param input.getElementRef - Stable ref callback of the roving element.
 * @param input.hostTag - Native tag of the pill host (touch entry target).
 * @param input.index - Flat roving index of the button.
 * @param input.isCovered - Whether the fullscreen sheet covers the pill.
 * @param input.isEntered - Whether the touch pill has been entered.
 * @param input.isNonTouch - Whether the platform has no touch-primary input.
 * @param input.tags - Native focus tags of the mounted pill buttons.
 * @param input.trackFocusedOrdinal - Records the focused roving index.
 * @param input.upTarget - Native tag of the page element above the pill.
 * @returns The D-pad target props, or undefined when the gate is inert.
 */
export const buildMiniPillElementTarget = ({
  elementCount,
  focusRequest,
  gateActive,
  getElementRef,
  hostTag,
  index,
  isCovered,
  isEntered,
  isNonTouch,
  tags,
  trackFocusedOrdinal,
  upTarget,
}: MiniPillElementTargetInput): DpadFocusTarget | undefined => {
  if (isCovered) return { focusable: false }
  if (!gateActive) return undefined

  const selfTag = tags.get(index)
  const leftIndex = index === 0 ? elementCount - 1 : index - 1
  const rightIndex = index === elementCount - 1 ? 0 : index + 1

  return {
    focusable: isNonTouch ? true : isEntered,
    hasTVPreferredFocus: isNonTouch ? false : focusRequest === index,
    nextFocusDown: selfTag,
    nextFocusLeft: tags.get(leftIndex) ?? selfTag,
    nextFocusRight: tags.get(rightIndex) ?? selfTag,
    nextFocusUp: isNonTouch ? upTarget : hostTag,
    onFocus: (event: FocusEvent) => {
      event?.stopPropagation?.()
      trackFocusedOrdinal(index)
    },
    ref: getElementRef(index),
  }
}
