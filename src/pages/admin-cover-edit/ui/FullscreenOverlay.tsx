import Ionicons from '@expo/vector-icons/Ionicons'
import { type ReactNode } from 'react'
import { Modal, Platform } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEscapeKey } from 'shared/lib/escape-key'
import { GlassIsland } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
import { overlayStyles } from './overlayStyles'

export const FULLSCREEN_CLOSE_LABEL = 'Закрыть просмотр'
export const FULLSCREEN_GESTURE_ROOT_TEST_ID = 'fullscreen-gesture-root'

// One fullscreen modal base for every cover-editor surface: the zoom viewer,
// the eyedropper sampling screen and the blurhash fullscreen preview. Children
// are expected to fill the screen (the shared canvas reads absolute-fill), so
// they never depend on flex sizing inside a centered container.
//
// Close is explicit only: the glass X (or the sampling island's cancel) and the
// Escape key on web. A backdrop or image tap never dismisses — fullscreen views
// are for inspecting the picture, so a stray tap must not lose the view. Android
// hardware back keeps dismissing through `onRequestClose`.
export const FullscreenOverlay = ({
  children,
  onClose,
  showCloseButton = true,
  visible,
}: {
  children: ReactNode
  onClose: () => void
  showCloseButton?: boolean
  visible: boolean
}) => {
  const { currentTheme, isLight } = useTheme()
  const { top } = useSafeAreaInsets()

  useEscapeKey({ enabled: Platform.OS === 'web' && visible, onEscape: onClose })

  return (
    <Modal transparent visible={visible} animationType='fade' onRequestClose={onClose}>
      {/* A native Modal opens its own view hierarchy, so gesture handlers need
          their own root here: without it the pan/pinch detectors inside never
          receive touches and the content looks dead. */}
      <GestureHandlerRootView
        testID={FULLSCREEN_GESTURE_ROOT_TEST_ID}
        style={[overlayStyles.root, { backgroundColor: isLight ? COLORS.white : COLORS.black }]}
      >
        {children}
        {showCloseButton ? (
          <GlassIsland
            isLight={isLight}
            onPress={onClose}
            accessibilityLabel={FULLSCREEN_CLOSE_LABEL}
            hostStyle={[overlayStyles.close, { top: top + 12 }]}
          >
            <Ionicons size={24} name='close' color={currentTheme.icon} />
          </GlassIsland>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  )
}
