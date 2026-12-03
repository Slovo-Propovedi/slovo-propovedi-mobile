import Ionicons from '@expo/vector-icons/Ionicons'
import { type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from 'shared/ui/theme'
import { overlayStyles } from './overlayStyles'

export const FULLSCREEN_CLOSE_LABEL = 'Закрыть просмотр'

// One fullscreen modal base for every cover-editor surface: the zoom viewer,
// the eyedropper sampling screen and the blurhash fullscreen preview. Children
// are expected to fill the screen (the shared canvas reads absolute-fill), so
// they never depend on flex sizing inside a centered container.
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
  const { currentTheme } = useTheme()
  const { top } = useSafeAreaInsets()

  return (
    <Modal transparent visible={visible} animationType='fade' onRequestClose={onClose}>
      <View style={overlayStyles.root}>
        <Pressable
          onPress={onClose}
          accessibilityRole='button'
          style={StyleSheet.absoluteFill}
          accessibilityLabel={FULLSCREEN_CLOSE_LABEL}
        />
        {children}
        {showCloseButton ? (
          <Pressable
            onPress={onClose}
            accessibilityRole='button'
            accessibilityLabel={FULLSCREEN_CLOSE_LABEL}
            style={[overlayStyles.close, { top: top + 12 }]}
          >
            <Ionicons size={24} name='close' color={currentTheme.onPrimary} />
          </Pressable>
        ) : null}
      </View>
    </Modal>
  )
}
