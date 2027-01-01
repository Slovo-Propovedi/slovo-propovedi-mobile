/**
 * Whether the menu jelly effects (drag, wheel, arrow and TV pulses) apply:
 * only to menus that fit without internal scrolling. A long menu keeps its
 * native scroll and none of the jelly triggers attach.
 * @param params - Menu height, layout viewport height and edge gap.
 * @param params.gap - Margin kept from the window edges.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.viewportHeight - Layout viewport height in px.
 * @returns True when the menu fits without internal scrolling.
 */
export const canMenuJelly = ({
  gap,
  menuHeight,
  viewportHeight,
}: {
  gap: number
  menuHeight: number
  viewportHeight: number
}): boolean => menuHeight > 0 && menuHeight < viewportHeight - 2 * gap
