import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { type ThemeColors, withAlpha } from 'shared/ui/theme'
import { TouchableButton } from 'shared/ui/touchable-button'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { descriptionStyles as styles } from './PlaylistDescription.styles'

const COLLAPSED_LINES = 2
// Layout heights are floats; a sub-pixel difference must not read as clamping.
const HEIGHT_EPSILON = 0.5
const MORE_LABEL = 'ЕЩЁ'
const COLLAPSE_LABEL = 'СВЕРНУТЬ'
const EXPAND_LABEL = 'Показать описание полностью'
const COLLAPSE_ACCESSIBILITY_LABEL = 'Свернуть описание'

/**
 * Playlist description clamped to two lines with an «ЕЩЁ» expander.
 *
 * Clamp detection compares laid-out heights: the visible text keeps
 * `numberOfLines={2}` while an invisible copy of the same text renders without
 * a line limit. `onTextLayout` is a no-op in react-native-web, but `onLayout`
 * fires on every platform, so heights are the portable signal.
 * @param props - Text, artwork palette and theme fallback.
 * @param props.palette - Artwork palette used for text and fade colors.
 * @param props.text - Playlist description text.
 * @param props.theme - Active theme fallback colors.
 */
export const PlaylistDescription = ({
  palette,
  text,
  theme,
}: {
  palette: ArtworkPaletteResult
  text: string
  theme: ThemeColors
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [visibleHeight, setVisibleHeight] = useState<null | number>(null)
  const [fullHeight, setFullHeight] = useState<null | number>(null)
  const background = palette.dominant ?? theme.background
  const textColor = palette.colors?.textMuted ?? theme.textMuted
  const emphasisColor = palette.colors?.text ?? theme.text
  const isClamped =
    fullHeight !== null && visibleHeight !== null && fullHeight > visibleHeight + HEIGHT_EPSILON
  const showExpander = isClamped && !isExpanded

  return (
    <View style={styles.container}>
      <Text
        style={[styles.text, { color: textColor }]}
        numberOfLines={isExpanded ? undefined : COLLAPSED_LINES}
        onLayout={event => setVisibleHeight(event.nativeEvent.layout.height)}
      >
        {text}
      </Text>
      <View
        pointerEvents='none'
        accessibilityElementsHidden
        style={styles.measureLayer}
        importantForAccessibility='no-hide-descendants'
      >
        <Text
          style={[styles.text, { color: textColor }]}
          onLayout={event => setFullHeight(event.nativeEvent.layout.height)}
        >
          {text}
        </Text>
      </View>
      {showExpander ? (
        <View style={styles.expander}>
          <LinearGradient
            pointerEvents='none'
            end={{ x: 1, y: 0 }}
            start={{ x: 0, y: 0 }}
            style={StyleSheet.absoluteFill}
            colors={[withAlpha(background, 0), background]}
          />
          <TouchableButton
            style={styles.moreButton}
            accessibilityLabel={EXPAND_LABEL}
            onPress={() => setIsExpanded(true)}
          >
            <Text style={[styles.toggleLabel, { color: emphasisColor }]}>{MORE_LABEL}</Text>
          </TouchableButton>
        </View>
      ) : null}
      {isExpanded ? (
        <TouchableButton
          style={styles.collapseButton}
          onPress={() => setIsExpanded(false)}
          accessibilityLabel={COLLAPSE_ACCESSIBILITY_LABEL}
        >
          <Text style={[styles.toggleLabel, { color: textColor }]}>{COLLAPSE_LABEL}</Text>
        </TouchableButton>
      ) : null}
    </View>
  )
}
