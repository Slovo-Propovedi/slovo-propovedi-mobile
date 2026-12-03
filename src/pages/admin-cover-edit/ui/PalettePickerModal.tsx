import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BRAND_COLOR } from 'shared/brand'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { PALETTE_COLORS } from '../lib/paletteColors'
import { styles } from './styles'

const TITLE = 'Выберите цвет'
const SELECTED_BORDER = 3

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

  return (
    <Modal transparent visible={visible} animationType='slide' onRequestClose={onClose}>
      <Pressable onPress={onClose} style={styles.modalBackdrop} accessibilityLabel='Закрыть'>
        <Pressable
          style={[
            styles.modalCard,
            { backgroundColor: currentTheme.surface, paddingBottom: bottom + INDENTS.medium },
          ]}
        >
          <Text style={[styles.modalTitle, { color: currentTheme.text }]}>{TITLE}</Text>
          <ScrollView>
            <View style={styles.swatchGrid}>
              {PALETTE_COLORS.map(color => (
                <Pressable
                  key={color}
                  accessibilityRole='button'
                  accessibilityLabel={`Цвет ${color}`}
                  accessibilityState={{ selected: color === selectedColor }}
                  onPress={() => {
                    onSelect(color)
                    onClose()
                  }}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: color,
                      borderColor:
                        color === selectedColor
                          ? currentTheme.primary
                          : color === BRAND_COLOR
                            ? currentTheme.textMuted
                            : 'transparent',
                      borderWidth: color === selectedColor ? SELECTED_BORDER : 2,
                    },
                  ]}
                />
              ))}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
