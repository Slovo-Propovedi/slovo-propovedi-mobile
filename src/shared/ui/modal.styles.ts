import { Platform, StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from './layout/appMaxWidth'
import { INDENTS } from './theme/themed'

// Readable floor for content-sized dialogs: short-content dialogs opt into it
// in their own styles instead of shrinking under a few words.
export const MODAL_MIN_WIDTH = 300

export const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
  },
  backdropPressable: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  contentContainer: {
    // Content-sized: the dialog wraps its narrowest content (for example the
    // share QR column) instead of forcing a full-width shell with side gutters.
    // Desktop-web caps it to the same centered column as the rest of the UI
    // (APP_MAX_CONTENT_WIDTH, web-only → undefined on native, so phones keep
    // their width). alignSelf centers it inside the full-width backdrop.
    alignSelf: 'center',
    borderRadius: 16,
    boxShadow: '0px 4px 8px rgba(0,0,0,0.3)',
    elevation: 8,
    // On web leave a visible margin around the dialog instead of filling the
    // whole viewport; native keeps the safe-area gap from the backdrop padding.
    maxHeight: Platform.select({ default: '100%', web: '90%' }),
    maxWidth: APP_MAX_CONTENT_WIDTH,
    overflow: 'hidden',
  },
})
