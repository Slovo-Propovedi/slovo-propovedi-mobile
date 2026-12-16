import { type ReactNode, useRef } from 'react'
import {
  type ColorValue,
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
  type ViewInstance,
} from 'react-native'
import { useEscapeKey } from '../../lib/escape-key/useEscapeKey'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { TvModalFocusScope } from '../tv-modal-focus/TvModalFocusScope'
import { ConfirmDialogButton } from './ConfirmDialogButton'
import { getDialogWidthStyle, styles } from './styles'
import { useDialogBodyOverflow } from './useDialogBodyOverflow'

export const ConfirmDialog = ({
  cancelIcon,
  cancelText = 'Отмена',
  children,
  confirmColor,
  confirmIcon,
  confirmText = 'ОК',
  hideCancel = false,
  icon,
  message,
  onCancel,
  onConfirm,
  onEscape,
  title,
  visible,
}: {
  cancelIcon?: ReactNode
  cancelText?: string
  children?: ReactNode
  confirmColor?: ColorValue
  confirmIcon?: ReactNode
  confirmText?: string
  hideCancel?: boolean
  icon?: ReactNode
  message: string | string[]
  onCancel: () => void
  onConfirm: () => void
  onEscape?: () => void
  title: string
  visible: boolean
}) => {
  const messages = Array.isArray(message) ? message : [message]
  const { currentTheme } = useTheme()
  const resolvedConfirmColor = confirmColor ?? currentTheme.primary
  const confirmButtonRef = useRef<null | ViewInstance>(null)
  const body = useDialogBodyOverflow()
  const isTV = isTVPlatform()

  useEscapeKey({
    enabled: Platform.OS === 'web' && visible,
    // Esc mirrors the dismissal path; callers with a non-dismissal onCancel override it explicitly
    onEscape: onEscape ?? onCancel,
  })

  return (
    <Modal
      transparent
      visible={visible}
      animationType='fade'
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <TvModalFocusScope style={styles.focusScope} initialFocusRef={confirmButtonRef}>
          <View
            style={[
              styles.dialog,
              getDialogWidthStyle(isTV),
              { backgroundColor: currentTheme.surface },
            ]}
          >
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <Text style={[styles.title, { color: currentTheme.text }]}>{title}</Text>
            <ScrollView
              onLayout={body.onLayout}
              style={styles.messageScroll}
              scrollEnabled={body.isOverflowing}
              onContentSizeChange={body.onContentSizeChange}
              showsVerticalScrollIndicator={body.isOverflowing}
            >
              {messages.map((msg, index) => (
                <Text key={index} style={[styles.message, { color: currentTheme.text }]}>
                  {msg}
                </Text>
              ))}
            </ScrollView>
            {children}
            <View style={styles.buttons}>
              {!hideCancel && (
                <ConfirmDialogButton
                  icon={cancelIcon}
                  isConfirm={false}
                  text={cancelText}
                  onPress={onCancel}
                />
              )}
              <ConfirmDialogButton
                isConfirm
                icon={confirmIcon}
                text={confirmText}
                onPress={onConfirm}
                ref={confirmButtonRef}
                color={resolvedConfirmColor}
              />
            </View>
          </View>
        </TvModalFocusScope>
      </View>
    </Modal>
  )
}
