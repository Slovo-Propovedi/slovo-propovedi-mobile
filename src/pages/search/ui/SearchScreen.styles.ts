import { StyleSheet } from 'react-native'
import { INDENTS } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Small breathing room below the top safe-area inset, which the screen
    // wrapper already applies.
    paddingTop: INDENTS.low,
  },
})
