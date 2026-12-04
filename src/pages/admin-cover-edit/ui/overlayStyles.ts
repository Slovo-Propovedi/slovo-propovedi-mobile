import { StyleSheet } from 'react-native'
import { MIN_TOUCH_TARGET } from 'shared/ui/theme'

// Fullscreen modal chrome shared by the zoom viewer, sampling overlay and the
// blurhash preview. The image canvases inside it fill the screen absolutely —
// flex sizing inside a centered container collapsed their width to zero, which
// is what left only the black backdrop visible.
export const overlayStyles = StyleSheet.create({
  canvas: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  close: {
    alignItems: 'center',
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    position: 'absolute',
    right: 16,
    width: MIN_TOUCH_TARGET,
    zIndex: 2,
  },
  image: { height: '100%', width: '100%' },
  // The image backdrop is theme-aware at the call site (white in light, black
  // in dark) — it is the matte behind the picture, not app chrome.
  root: { flex: 1 },
})
