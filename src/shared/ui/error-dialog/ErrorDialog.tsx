import { Ionicons } from '@expo/vector-icons'
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useEscapeKey } from '../../lib/escape-key/useEscapeKey'
import { Button } from '../button'
import { APP_MAX_CONTENT_WIDTH } from '../layout/appMaxWidth'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { TvModalFocusScope } from '../tv-modal-focus/TvModalFocusScope'
import { useErrorCopy } from './useErrorCopy'

export const ErrorDialog = ({
  detail,
  message,
  onDismiss,
  visible,
}: {
  detail: string
  message: string
  onDismiss: () => void
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const { copied, handleCopy } = useErrorCopy(message, detail)

  useEscapeKey({
    enabled: Platform.OS === 'web' && visible,
    onEscape: onDismiss,
  })

  return (
    <Modal transparent visible={visible} animationType='fade' onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <TvModalFocusScope>
          <View style={[styles.dialog, { backgroundColor: currentTheme.surface }]}>
            <Ionicons size={48} name='warning' style={styles.icon} color={currentTheme.primary} />
            <Text style={[styles.title, { color: currentTheme.text }]}>Ошибка</Text>
            <ScrollView alwaysBounceVertical style={styles.scrollContent}>
              <Text style={[styles.message, { color: currentTheme.text }]}>{message}</Text>
              <View style={[styles.detailContainer, { backgroundColor: currentTheme.background }]}>
                <Text style={[styles.detailTitle, { color: currentTheme.textMuted }]}>
                  Детали ошибки:
                </Text>
                <Text selectable style={[styles.detailText, { color: currentTheme.text }]}>
                  {detail}
                </Text>
              </View>
            </ScrollView>
            <View style={styles.buttonContainer}>
              <Button
                onPress={handleCopy}
                titleStyle={{ color: currentTheme.onPrimary }}
                title={copied ? '✓ Скопировано' : '📋 Копировать'}
                style={[styles.button, { backgroundColor: currentTheme.textMuted }]}
              />
              <Button
                title='Закрыть'
                onPress={onDismiss}
                focusRingVariant='contrast'
                titleStyle={{ color: currentTheme.onPrimary }}
                style={[styles.button, { backgroundColor: currentTheme.primary }]}
              />
            </View>
          </View>
        </TvModalFocusScope>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  button: {
    borderRadius: RADIUSES.low,
  },
  buttonContainer: {
    flexShrink: 0,
    gap: INDENTS.low,
    width: '100%',
  },
  detailContainer: {
    borderRadius: RADIUSES.low,
    marginBottom: INDENTS.high,
    padding: INDENTS.medium,
    width: '100%',
  },
  detailText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: FONT_SIZES.sm,
    lineHeight: 16,
  },
  detailTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
    marginBottom: INDENTS.low,
  },
  dialog: {
    alignItems: 'center',
    borderRadius: RADIUSES.high,
    maxHeight: '85%',
    // Desktop-web: cap to the shared column; parent `overlay` centers it.
    maxWidth: APP_MAX_CONTENT_WIDTH,
    overflow: 'hidden',
    padding: INDENTS.high,
    width: '100%',
  },
  icon: {
    marginBottom: INDENTS.medium,
  },
  message: {
    fontSize: FONT_SIZES.base,
    marginBottom: INDENTS.medium,
    textAlign: 'center',
  },
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    flex: 1,
    justifyContent: 'center',
    padding: INDENTS.high,
  },
  scrollContent: {
    flexShrink: 1,
    marginBottom: INDENTS.medium,
    width: '100%',
  },
  title: {
    fontSize: FONT_SIZES.h1,
    fontWeight: 'bold',
    marginBottom: INDENTS.medium,
  },
})
