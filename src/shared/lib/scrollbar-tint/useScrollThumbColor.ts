import { useEffect } from 'react'
import { applyScrollThumbColor } from './scrollThumbColor'

/**
 * Applies a vertical scrollbar thumb color to the attached scroll view and
 * re-applies it when the ref object or the color changes (`null` restores the
 * original system thumb). The effect form re-applies only on ref-object/color
 * change: a list that can re-mount in place (node churn inside a stable ref
 * object) must use the callback form `useThemedScrollThumbRef` instead.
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
