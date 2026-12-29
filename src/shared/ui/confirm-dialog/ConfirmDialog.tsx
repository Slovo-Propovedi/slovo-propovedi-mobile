import { type ReactNode, useEffect, useRef } from 'react'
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
import { focusDomNode } from '../../lib/tab-cycle/webTabCycle.dom'
import { ModalHeader } from '../modal-header/ModalHeader'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { TvModalFocusScope } from '../tv-modal-focus/TvModalFocusScope'
import { ConfirmDialogButton } from './ConfirmDialogButton'
import { styles } from './styles'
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
  titleColor,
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
  titleColor?: ColorValue
  visible: boolean
}) => {
  const messages = Array.isArray(message) ? message : [message]
  const { currentTheme } = useTheme()
  const resolvedConfirmColor = confirmColor ?? currentTheme.primary
  const confirmButtonRef = useRef<null | ViewInstance>(null)
  const body = useDialogBodyOverflow()

  useEscapeKey({
    enabled: Platform.OS === 'web' && visible,
    // Esc mirrors the dismissal path; callers with a non-dismissal onCancel override it explicitly
    onEscape: onEscape ?? onCancel,
  })

  // Web mirrors the TV scope's initial focus: opening the dialog moves DOM
  // focus onto the primary action (the ring still renders only when keyboard
  // modality is armed, so touch focus stays ringless).
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return
    focusDomNode(confirmButtonRef.current)
  }, [visible])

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
          <View style={[styles.dialog, { backgroundColor: currentTheme.surface }]}>
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <ModalHeader
              isFlush
              title={title}
              style={styles.header}
              onClose={onEscape ?? onCancel}
              titleStyle={titleColor !== undefined ? { color: titleColor } : undefined}
            />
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
