import { useEffect } from 'react'
import { applyScrollThumbColor } from './scrollThumbColor'

/**
 * Applies a vertical scrollbar thumb color to the attached scroll view and
 * re-applies it when the ref object or the color changes (`null` restores the
 * original system thumb).
 * @param scrollRef - Ref of a FlatList or ScrollView.
 * @param color - Signed ARGB int, or `null` for the system thumb.
 */
export const useScrollThumbColor = (
  scrollRef: { current: unknown } | null,
  color: null | number,
) => {
  useEffect(() => {
    applyScrollThumbColor(scrollRef?.current ?? null, color)
  }, [color, scrollRef])
}
