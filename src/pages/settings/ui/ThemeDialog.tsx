import { StyleSheet, View } from 'react-native'
import { ModalHeader } from 'shared/ui'
import { Modal } from 'shared/ui/modal'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { ThemeSelector } from './ThemeSelector'

export const ThemeDialog = ({
  onDismiss,
  visible,
}: {
  onDismiss: () => void
  visible: boolean
}) => {
  const { currentTheme } = useTheme()

  return (
    <Modal visible={visible} onBackdropPress={onDismiss}>
      <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
        <ModalHeader isFlush onClose={onDismiss} style={styles.header} title='Тема оформления' />
        <ThemeSelector onSelect={onDismiss} />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: INDENTS.high,
    width: '100%',
  },
  header: { paddingTop: 0 },
})
