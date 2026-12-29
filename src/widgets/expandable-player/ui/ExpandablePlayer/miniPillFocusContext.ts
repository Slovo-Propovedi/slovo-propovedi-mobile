import { createContext, useContext } from 'react'
import { type ViewInstance } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'

const MINI_PILL_ELEMENT_COUNT = 9
const MINI_PILL_TOUCH_ELEMENT_COUNT = 8
const MINI_PILL_COMPACT_ELEMENT_COUNT = 2
const MINI_PILL_TOUCH_COMPACT_ELEMENT_COUNT = 1

// Flat roving order of the wide pill toolbar, left to right: the transport
// cluster (repeat, prev, play, next, favorite) then the menu, text, playlist and
// expand buttons of the right cluster. The compact pill roves play then expand.
export const MINI_PILL_FOCUS_SLOTS = {
  compactExpand: 1,
  compactPlay: 0,
  expand: 8,
  favorite: 4,
  menu: 5,
  next: 3,
  play: 2,
  playlist: 7,
  prev: 1,
  repeat: 0,
  text: 6,
} as const

/**
 * Roving stop count of the active pill layout: non-touch platforms add the
 * expand chevron to both layouts, touch platforms keep the compact pill's
 * single play stop.
 * @param root0 - Active layout flags.
 * @param root0.isNonTouch - Whether the platform has no touch-primary input.
 * @param root0.isWideLayout - Whether the wide toolbar is mounted.
 * @returns Number of flat roving stops the pill gate maps.
 */
export const getMiniPillElementCount = ({
  isNonTouch,
  isWideLayout,
}: {
  isNonTouch: boolean
  isWideLayout: boolean
}): number => {
  if (!isWideLayout)
    return isNonTouch ? MINI_PILL_COMPACT_ELEMENT_COUNT : MINI_PILL_TOUCH_COMPACT_ELEMENT_COUNT

  return isNonTouch ? MINI_PILL_ELEMENT_COUNT : MINI_PILL_TOUCH_ELEMENT_COUNT
}

const MiniPillFocusContext = createContext<((slot: number) => DpadFocusTarget | undefined) | null>(
  null,
)

export const MiniPillFocusProvider = MiniPillFocusContext.Provider

/** Shared ref of the persistent transport layer that joins the pill DOM arrow group. */
interface MiniPillMemberRootRef {
  current: unknown
}

const MiniPillMemberRootContext = createContext<MiniPillMemberRootRef | null>(null)

export const MiniPillMemberRootProvider = MiniPillMemberRootContext.Provider

/**
 * Reads the shared persistent-transport member root ref of the active stage.
 * @returns The ref, or null when the pill renders outside the player stage.
 */
export const useMiniPillMemberRoot = (): MiniPillMemberRootRef | null =>
  useContext(MiniPillMemberRootContext)

/** Gate returned by `useMiniPillDpadGate`, shared by the pill and persistent transport. */
export interface MiniPillFocusGate {
  getElementTarget: (index: number) => DpadFocusTarget | undefined
  hostRef: (node: null | ViewInstance) => void
  hostTarget: DpadFocusTarget | undefined
}

/**
 * Native D-pad target of one mini-pill control. Returns undefined off the
 * gated platforms or outside the provider, so controls keep their defaults.
 * @param slot - Flat roving slot of the control in the wide pill toolbar.
 */
export const useMiniPillFocusTarget = (slot: number): DpadFocusTarget | undefined => {
  const getTarget = useContext(MiniPillFocusContext)
  if (getTarget === null) return undefined

  return getTarget(slot)
}
