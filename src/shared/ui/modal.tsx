import { useEffect, useRef } from 'react'
import { Platform, Pressable, Modal as RNModal, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEscapeKey } from '../lib/escape-key/useEscapeKey'
import { hapticLight } from '../lib/haptics'
import { FocusRingSurfaceProvider } from './focus-ring/focusRingSurface'
import { APP_MAX_CONTENT_WIDTH } from './layout/appMaxWidth'
import { useTheme } from './theme/ThemeContext/useTheme'
import { INDENTS } from './theme/themed'
import { Toast } from './toast/Toast'
import { TvModalFocusScope } from './tv-modal-focus/TvModalFocusScope'

const BACKDROP_TEST_ID = 'modal-backdrop'

// Небольшой зазор между системной безопасной зоной и содержимым модалки.
const SAFE_AREA_GAP = INDENTS.medium

export const Modal = ({
  children,
  onBackdropPress,
  onEscape,
  visible,
}: React.PropsWithChildren<{
  /** Backdrop tap target; omit to make a backdrop tap a no-op. */
  onBackdropPress?: () => void
  /** Web Escape / Android hardware back target; defaults to `onBackdropPress`. */
  onEscape?: () => void
  visible: boolean
}>) => {
  const { currentTheme } = useTheme()
  const insets = useSafeAreaInsets()
  const onBackdropPressRef = useRef(onBackdropPress)
  const onEscapeRef = useRef(onEscape)

  useEffect(() => {
    onBackdropPressRef.current = onBackdropPress
    onEscapeRef.current = onEscape
  })

  // The fullscreen player and search register their own Escape layers; a modal
  // on top must win — the shared stack dispatches to the topmost layer only.
  // A modal can opt out of backdrop dismissal while still closing on Escape.
  useEscapeKey({
    enabled: Platform.OS === 'web' && visible,
    onEscape: () => (onEscapeRef.current ?? onBackdropPressRef.current)?.(),
  })

  return (
    // onRequestClose closes the modal on Android hardware back (RN requires it
    // when visible on Android). On web the same effect comes from the Escape
    // layer above.
    <RNModal
      transparent
      visible={visible}
      animationType='fade'
      statusBarTranslucent
      onRequestClose={onBackdropPress ?? onEscape}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: currentTheme.backdrop,
            paddingBottom: insets.bottom + SAFE_AREA_GAP,
            paddingTop: insets.top + SAFE_AREA_GAP,
          },
        ]}
      >
        {/* Backdrop is deliberately a role-less Pressable: it is not a button, and a
            button role would wrap the whole dialog in <button> on web (nested buttons,
            screen readers announce the dialog as one button).

            It is an absolute-fill SIBLING of the content, not its parent. As a parent
            it received the bubbling press from every click inside the dialog — on
            react-native-web that closed the modal as soon as a TextInput was focused.
            As a sibling it only sees presses that land on the backdrop itself. */}
        <Pressable
          tabIndex={-1}
          focusable={false}
          onPress={onBackdropPress}
          testID={BACKDROP_TEST_ID}
          style={styles.backdropPressable}
          onPressIn={onBackdropPress ? hapticLight : undefined}
        />
        <View style={[styles.contentContainer, { backgroundColor: currentTheme.surface }]}>
          <FocusRingSurfaceProvider>
            <TvModalFocusScope>{children}</TvModalFocusScope>
          </FocusRingSurfaceProvider>
        </View>
      </View>
      {/* A native modal window paints above the app root, so the root-level
          Toast would be hidden behind the backdrop. Mounting a second Toast
          inside the modal keeps toasts visible while a dialog is open. */}
      <Toast />
    </RNModal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
  },
  backdropPressable: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  contentContainer: {
    // Desktop-web: cap the dialog to the same centered column as the rest of
    // the UI (APP_MAX_CONTENT_WIDTH, web-only → undefined on native, so phones
    // are unchanged). alignSelf centers it inside the full-width backdrop.
    alignSelf: 'center',
    borderRadius: 16,
    boxShadow: '0px 4px 8px rgba(0,0,0,0.3)',
    elevation: 8,
    // On web leave a visible margin around the dialog instead of filling the
    // whole viewport; native keeps the safe-area gap from the backdrop padding.
    maxHeight: Platform.select({ default: '100%', web: '90%' }),
    maxWidth: APP_MAX_CONTENT_WIDTH,
    overflow: 'hidden',
    width: '100%',
  },
})
