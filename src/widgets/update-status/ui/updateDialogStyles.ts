import { StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const updateDialogStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
  },
  buttons: {
    flexDirection: 'row',
    gap: INDENTS.medium,
  },
  dialog: {
    // Content-fit: readable minimum, capped to the shared centered column;
    // undefined maxWidth on native.
    alignSelf: 'center',
    borderRadius: RADIUSES.middle,
    maxWidth: APP_MAX_CONTENT_WIDTH,
    minWidth: MODAL_MIN_WIDTH,
    padding: INDENTS.high,
  },
  header: { paddingTop: 0 },
  link: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  linkButton: {
    alignSelf: 'center',
    marginTop: INDENTS.medium,
  },
  message: {
    fontSize: FONT_SIZES.base,
    lineHeight: FONT_SIZES.base * 1.5,
    marginBottom: INDENTS.high,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    marginBottom: INDENTS.medium,
  },
})
