import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useEffect } from 'react'
import { Modal, Pressable, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const MIN_SCALE = 1
const MAX_SCALE = 4
const DOUBLE_TAP_SCALE = 2
const CLOSE_LABEL = 'Закрыть просмотр'

export const CoverZoomViewer = ({
  onClose,
  uri,
  visible,
}: {
  onClose: () => void
  uri: string
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const { top } = useSafeAreaInsets()
  const scale = useSharedValue(1)
  const translateX = useSharedValue(0)
  const translateY = useSharedValue(0)

  useEffect(() => {
    if (!visible) return

    scale.value = 1
    translateX.value = 0
    translateY.value = 0
  }, [scale, translateX, translateY, visible])

  /* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated in the reset effect and gesture worklets */
  useEffect(() => {
    if (!visible) return

    scale.value = 1
    translateX.value = 0
    translateY.value = 0
  }, [scale, translateX, translateY, visible])

  const pinch = Gesture.Pinch().onUpdate(event => {
    'worklet'
    scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, event.scale))
  })

  const pan = Gesture.Pan().onUpdate(event => {
    'worklet'
    if (scale.value <= MIN_SCALE) return
    translateX.value = event.translationX
    translateY.value = event.translationY
  })

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      'worklet'
      const nextScale = scale.value > MIN_SCALE ? MIN_SCALE : DOUBLE_TAP_SCALE
      scale.value = withTiming(nextScale)
      if (nextScale === MIN_SCALE) {
        translateX.value = withTiming(0)
        translateY.value = withTiming(0)
      }
    })
  /* eslint-enable react-hooks/immutability -- end of the intentional shared-value mutation block */

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }))

  return (
    <Modal transparent visible={visible} animationType='fade' onRequestClose={onClose}>
      <View style={styles.zoomRoot}>
        <Pressable
          onPress={onClose}
          style={styles.backdrop}
          accessibilityRole='button'
          accessibilityLabel={CLOSE_LABEL}
        />
        <View pointerEvents='box-none' style={styles.zoomBackdrop}>
          <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
            <Animated.View style={[styles.backdrop, imageStyle]}>
              <Image
                source={{ uri }}
                contentFit='contain'
                style={styles.zoomImage}
                accessibilityLabel='Обложка'
              />
            </Animated.View>
          </GestureDetector>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityRole='button'
          accessibilityLabel={CLOSE_LABEL}
          style={[styles.zoomClose, { top: top + 12 }]}
        >
          <Ionicons size={24} name='close' color={currentTheme.onPrimary} />
        </Pressable>
      </View>
    </Modal>
  )
}
