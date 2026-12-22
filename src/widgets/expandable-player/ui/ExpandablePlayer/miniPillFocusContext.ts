import { createContext, useContext } from 'react'
import { type DpadFocusTarget } from 'shared/lib/tv'

export const MINI_PILL_ELEMENT_COUNT = 9
export const MINI_PILL_TOUCH_ELEMENT_COUNT = 8
export const MINI_PILL_COMPACT_ELEMENT_COUNT = 1

// Flat roving order of the wide pill toolbar, left to right: the transport
// cluster (repeat, prev, play, next, favorite) then the menu, text and playlist
// buttons of the right cluster. The compact pill has a single stop (play).
export const MINI_PILL_FOCUS_SLOTS = {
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
 * Roving stop count of the active pill layout: the wide pill adds the expand
 * chevron on non-touch platforms, the compact pill keeps its single play stop.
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
  if (!isWideLayout) return MINI_PILL_COMPACT_ELEMENT_COUNT

  return isNonTouch ? MINI_PILL_ELEMENT_COUNT : MINI_PILL_TOUCH_ELEMENT_COUNT
}

const MiniPillFocusContext = createContext<((slot: number) => DpadFocusTarget | undefined) | null>(
  null,
)

export const MiniPillFocusProvider = MiniPillFocusContext.Provider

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
