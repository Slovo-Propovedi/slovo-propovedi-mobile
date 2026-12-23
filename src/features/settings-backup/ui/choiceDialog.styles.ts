import { StyleSheet } from 'react-native'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

// Общие стили диалогов выбора действия резервной копии (режим импорта и
// конфликт автосинхронизации).
export const choiceDialogStyles = StyleSheet.create({
  choice: {
    alignItems: 'center',
    borderRadius: 8,
    justifyContent: 'center',
    marginTop: INDENTS.medium,
    paddingVertical: INDENTS.middle,
  },
  choiceText: {
    fontSize: FONT_SIZES.base,
    fontWeight: 'bold',
  },
  container: {
    minWidth: MODAL_MIN_WIDTH,
    padding: INDENTS.high,
  },
  header: { paddingBottom: INDENTS.low, paddingTop: 0 },
  message: {
    fontSize: FONT_SIZES.sm,
    marginBottom: INDENTS.low,
  },
  primaryText: {
    fontSize: FONT_SIZES.base,
    fontWeight: 'bold',
  },
})
