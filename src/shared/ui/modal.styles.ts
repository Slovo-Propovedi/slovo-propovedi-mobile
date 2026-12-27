import { Platform, StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from './layout/appMaxWidth'
import { INDENTS } from './theme/themed'

// Uniform modal-shell contract: stretch to the available width (backdrop
// horizontal padding provides the side margins from the screen edges) and cap
// at the shared column width so desktop dialogs stay centered and readable.
// Content fills the shell — no per-modal width/minWidth.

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
    // Full-width shell (minus the backdrop side margins) capped at the shared
    // column width. alignSelf centers it on wide viewports where the cap is
    // narrower than the backdrop.
    alignSelf: 'center',
    borderRadius: 16,
    boxShadow: '0px 4px 8px rgba(0,0,0,0.3)',
    elevation: 8,
    // On web leave a visible margin around the dialog instead of filling the
    // whole viewport; native keeps the safe-area gap from the backdrop padding.
    maxHeight: Platform.select({ default: '100%', web: '90%' }),
    maxWidth: APP_MAX_CONTENT_WIDTH,
    overflow: 'hidden',
    width: '100%',
  },
})
