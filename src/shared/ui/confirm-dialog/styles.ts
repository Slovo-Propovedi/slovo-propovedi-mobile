import { Platform, StatusBar, StyleSheet, type ViewStyle } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from '../layout/appMaxWidth'
import { COLORS } from '../theme/colors'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'

const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0

// TV dialog width contract: grow with the available backdrop width instead of
// the fixed desktop column tuned for phone-sized windows, capped at 90% so a
// wide screen never produces an edge-to-edge wall of text.
export const DIALOG_WIDE_MAX_WIDTH = '90%' as const

export const getDialogWidthStyle = (isTV: boolean): ViewStyle => ({
  maxWidth: isTV ? DIALOG_WIDE_MAX_WIDTH : APP_MAX_CONTENT_WIDTH,
})

export const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
    paddingTop: statusBarHeight,
  },
  buttonContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    justifyContent: 'center',
  },
  buttons: {
    flexDirection: 'row',
    flexShrink: 0,
    gap: INDENTS.medium,
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: COLORS.disabled,
    borderRadius: RADIUSES.low,
    flex: 1,
    justifyContent: 'center',
    paddingVertical: INDENTS.middle,
  },
  cancelButtonText: {
    color: COLORS.black,
    fontSize: FONT_SIZES.base,
    textAlign: 'center',
  },
  confirmButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    flex: 1,
    justifyContent: 'center',
    paddingVertical: INDENTS.middle,
  },
  confirmButtonText: {
    fontSize: FONT_SIZES.base,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  dialog: {
    // Width cap comes from `getDialogWidthStyle` (TV percentage / shared column).
    alignSelf: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUSES.middle,
    maxHeight: '85%',
    overflow: 'hidden',
    padding: INDENTS.high,
    width: '100%',
  },
  // Fills the TV focus-guide wrapper with the backdrop box so the dialog's
  // percentage width/height resolve against the backdrop, not a shrink-wrapped
  // guide, and the guide centers the dialog.
  focusScope: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },
  iconContainer: { marginBottom: INDENTS.medium },
  message: {
    color: COLORS.text,
    fontSize: FONT_SIZES.base,
    lineHeight: FONT_SIZES.base * 1.5,
    marginBottom: INDENTS.high,
  },
  messageScroll: {
    flexShrink: 1,
    marginBottom: INDENTS.medium,
    width: '100%',
  },
  title: {
    color: COLORS.text,
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    marginBottom: INDENTS.medium,
  },
})
