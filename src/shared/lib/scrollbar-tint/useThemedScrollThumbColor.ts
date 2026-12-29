import { useTheme } from '../../ui/theme/ThemeContext/useTheme'
import { SCROLLBAR_THUMB_WHITE } from './scrollThumbColor'
import { useScrollThumbColor } from './useScrollThumbColor'

/**
 * Theme-driven scrollbar thumb of page lists: white on the dark theme, the
 * system default thumb on the light theme (following theme switches).
 * @param scrollRef - Ref of a page-level FlatList or ScrollView.
 */
export const useThemedScrollThumbColor = (scrollRef: { current: unknown } | null) => {
  const { isLight } = useTheme()

  useScrollThumbColor(scrollRef, isLight ? null : SCROLLBAR_THUMB_WHITE)
}
