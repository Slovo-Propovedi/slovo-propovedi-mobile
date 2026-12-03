import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BRAND_COLOR } from 'shared/brand'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { hexToHsv, hsvToHex } from '../lib/paletteColor'
import { BrightnessSlider } from './BrightnessSlider'
import { HueWheel } from './HueWheel'
import { paletteStyles } from './paletteStyles'
import { styles } from './styles'

const TITLE = 'Выберите цвет'
const DONE_LABEL = 'Готово'
const CLOSE_LABEL = 'Закрыть'
export const PALETTE_GESTURE_ROOT_TEST_ID = 'palette-gesture-root'

const initialHsv = (color: null | string) => hexToHsv(color ?? BRAND_COLOR)

// Standard HSV palette: a hue wheel plus a brightness slider. There is no alpha
// control by design — colors stay six-digit `#rrggbb`.
export const PalettePickerModal = ({
  onClose,
  onSelect,
  selectedColor,
  visible,
}: {
  onClose: () => void
  onSelect: (color: string) => void
  selectedColor: null | string
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const [hsv, setHsv] = useState(() => initialHsv(selectedColor))
  const [lastColor, setLastColor] = useState(selectedColor)

  if (lastColor !== selectedColor) {
    setLastColor(selectedColor)
    setHsv(initialHsv(selectedColor))
  }

  const hex = hsvToHex(hsv)

  const handleDone = () => {
    onSelect(hex)
    onClose()
  }

  return (
    <Modal transparent visible={visible} animationType='slide' onRequestClose={onClose}>
      {/* The hue wheel and brightness slider are pan gestures; a native Modal
          needs its own gesture root or the modal content never receives them. */}
      <GestureHandlerRootView style={styles.modalRoot} testID={PALETTE_GESTURE_ROOT_TEST_ID}>
        <Pressable onPress={onClose} style={styles.modalBackdrop} accessibilityLabel={CLOSE_LABEL}>
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: currentTheme.surface, paddingBottom: bottom + INDENTS.medium },
            ]}
          >
            <Text style={[styles.modalTitle, { color: currentTheme.text }]}>{TITLE}</Text>
            <View style={paletteStyles.body}>
              <HueWheel
                hue={hsv.hue}
                value={hsv.value}
                saturation={hsv.saturation}
                onChange={({ hue, saturation }) =>
                  setHsv(current => ({ ...current, hue, saturation }))
                }
              />
              <BrightnessSlider
                value={hsv.value}
                color={hsvToHex({ ...hsv, value: 1 })}
                onChange={value => setHsv(current => ({ ...current, value }))}
              />
              <View style={paletteStyles.previewRow}>
                <View
                  style={[
                    paletteStyles.preview,
                    { backgroundColor: hex, borderColor: currentTheme.textMuted },
                  ]}
                />
                <Text style={[paletteStyles.hexText, { color: currentTheme.text }]}>{hex}</Text>
              </View>
              <Pressable
                onPress={handleDone}
                accessibilityRole='button'
                accessibilityLabel={DONE_LABEL}
                style={[paletteStyles.doneButton, { backgroundColor: currentTheme.primary }]}
              >
                <Text style={[paletteStyles.doneLabel, { color: currentTheme.onPrimary }]}>
                  {DONE_LABEL}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  )
}
