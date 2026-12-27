import {
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { COLORS, PLAYER_SUBTITLE_ALPHA, type ThemeColors, withAlpha } from 'shared/ui/theme'
import { clamp01 } from '../../lib/expandStages'
import { getTitleColorProgress } from './expandTitleColor'

/**
 * Colour styles of the persistent title block across the expand flight: the
 * title and subtitle fade from the rest theme text colour to the fullscreen
 * white (with the subtitle alpha) on the title-colour progress axis.
 * @param currentTheme - Active theme (rest text colour source).
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const useTitleColorStyles = (currentTheme: ThemeColors, progress: SharedValue<number>) => {
  const reducedMotion = useReducedMotion()
  const fullTitleColor = COLORS.white
  const fullSubtitleColor = withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA)
  const titleColorStyle = useAnimatedStyle(() => {
    const p = clamp01(progress.value)

    if (reducedMotion) return { color: p > 0 ? fullTitleColor : currentTheme.text }

    return {
      color: interpolateColor(
        getTitleColorProgress(progress.value),
        [0, 1],
        [currentTheme.text, fullTitleColor],
      ),
    }
  })
  const subtitleColorStyle = useAnimatedStyle(() => {
    const p = clamp01(progress.value)
    if (reducedMotion) return { color: p > 0 ? fullSubtitleColor : currentTheme.text }

    return {
      color: interpolateColor(
        getTitleColorProgress(progress.value),
        [0, 1],
        [currentTheme.text, fullSubtitleColor],
      ),
    }
  })

  return { subtitleColorStyle, titleColorStyle }
}
