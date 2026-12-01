import { Text, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { styles } from './SearchBar.styles'

// Sits in the input's slot once a query is submitted and the field is blurred:
// the user reads "query в context" instead of the editable text. The field
// itself stays mounted underneath, so tapping still focuses the real input.
// The overlay is visual-only: the mounted input remains the single a11y target,
// otherwise a screen reader would announce the same query twice. It fills the
// fixed island-height field, so its font scale is capped (the tab-bar precedent).
export const SearchBarSubmittedLabel = ({
  contextLabel,
  query,
}: {
  contextLabel?: string
  query: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      accessible={false}
      pointerEvents='none'
      style={styles.submittedOverlay}
      importantForAccessibility='no-hide-descendants'
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={[styles.submittedText, styles.submittedTextQuery, { color: currentTheme.text }]}
      >
        {query}
      </Text>
      {contextLabel ? (
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          style={[
            styles.submittedText,
            styles.submittedTextSuffix,
            { color: currentTheme.textMuted },
          ]}
        >
          {` в ${contextLabel}`}
        </Text>
      ) : null}
    </View>
  )
}
