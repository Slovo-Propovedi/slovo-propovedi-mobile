import { Text, View } from 'react-native'
import { EdgeFadeContainer } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './SearchBar.styles'

const LABEL_FADE_TEST_ID = 'submitted-label-fade'

// Sits in the input's slot once a query is submitted and the field is blurred:
// the user reads "query в context" instead of the editable text. The field
// itself stays mounted underneath, so tapping still focuses the real input.
// The overlay is visual-only: the mounted input remains the single a11y target,
// otherwise a screen reader would announce the same query twice. It fills the
// fixed island-height field, so its font scale is capped (the tab-bar precedent).
// Both texts clip instead of ellipsizing, and the row's trailing edge is masked
// by the same edge fade the mini player uses, so the query and the suffix run
// out under the fade the way the reference does.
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
      <EdgeFadeContainer
        fading
        enabled
        testID={LABEL_FADE_TEST_ID}
        style={styles.submittedFade}
        contentStyle={styles.submittedFadeContent}
      >
        <View style={styles.submittedRow}>
          <Text
            numberOfLines={1}
            ellipsizeMode='clip'
            maxFontSizeMultiplier={1.2}
            style={[styles.submittedText, styles.submittedTextQuery, { color: currentTheme.text }]}
          >
            {query}
          </Text>
          {contextLabel ? (
            <Text
              numberOfLines={1}
              ellipsizeMode='clip'
              maxFontSizeMultiplier={1.2}
              style={[styles.submittedText, { color: currentTheme.textMuted }]}
            >
              {/* NBSP, not a regular space: the row is a flex container on web,
                  so this Text is its own block box and CSS strips a leading
                  collapsible space (the bug rendered «верав Слушать»). NBSP is
                  never collapsed and reads identically on native. */}
              {`\u00A0в ${contextLabel}`}
            </Text>
          ) : null}
        </View>
      </EdgeFadeContainer>
    </View>
  )
}
