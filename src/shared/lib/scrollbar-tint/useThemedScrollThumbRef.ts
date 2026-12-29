import { useCallback } from 'react'
import { useTheme } from '../../ui/theme/ThemeContext/useTheme'
import { applyScrollThumbColor, SCROLLBAR_THUMB_WHITE } from './scrollThumbColor'

type OuterScrollThumbRef<T> = ((node: null | T) => void) | { current: null | T } | null | undefined

const assignRef = <T>(ref: OuterScrollThumbRef<T>, node: null | T) => {
  if (typeof ref === 'function') ref(node)
  else if (ref !== null && ref !== undefined) ref.current = node
}

/**
 * Callback ref that forwards the node to an optional outer ref and applies the
 * theme-driven scrollbar thumb color on attach (page-level scroll views).
 * @param outerRef - Optional ref (callback or object) to forward the node to.
 */
export const useThemedScrollThumbRef = <T = unknown>(outerRef?: OuterScrollThumbRef<T>) => {
  const { isLight } = useTheme()
  const color = isLight ? null : SCROLLBAR_THUMB_WHITE

  return useCallback(
    (node: null | T) => {
      assignRef(outerRef, node)

      if (node !== null) applyScrollThumbColor(node, color)
    },
    [color, outerRef],
  )
}
