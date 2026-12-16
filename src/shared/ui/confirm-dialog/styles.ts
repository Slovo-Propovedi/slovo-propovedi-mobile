import { Platform, StatusBar, StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from '../layout/appMaxWidth'
import { COLORS } from '../theme/colors'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'

const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0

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
    // Content-fit height: no fixed height/flex, only the viewport-relative cap.
    // Desktop-web: cap to the shared centered column; undefined on native.
    alignSelf: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUSES.middle,
    maxHeight: '85%',
    maxWidth: APP_MAX_CONTENT_WIDTH,
    overflow: 'hidden',
    padding: INDENTS.high,
    width: '100%',
  },
  // Fills the TV focus-guide wrapper with the backdrop box so the dialog's
  // percentage maxHeight resolves against the viewport and the guide centers
  // the content-fit dialog. An auto-height wrapper collapsed the scroll body to
  // zero height and squeezed the dialog into a short box.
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
    // The body never grows the dialog before its content-fit height; ScrollView's
    // base style sets flexGrow: 1, so it is pinned to 0 here. flexShrink lets it
    // shrink only when the dialog hits the viewport cap.
    flexGrow: 0,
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
