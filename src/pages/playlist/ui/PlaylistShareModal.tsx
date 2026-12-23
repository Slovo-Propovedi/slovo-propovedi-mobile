import { Ionicons } from '@expo/vector-icons'
import { useEffect, useRef } from 'react'
import { Platform, StyleSheet, View, type ViewInstance } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { OnboardingTarget } from 'features/onboarding'
import { isShareSupported } from 'shared/lib/isShareSupported'
import { focusDomNode } from 'shared/lib/tab-cycle/webTabCycle.dom'
import { ModalHeader } from 'shared/ui'
import { Modal } from 'shared/ui/modal'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { PlaylistMenuRow } from './PlaylistMenuRow'

const ICON_SIZE = 18
const SEND_ICON = 'share-outline'
const COPY_ICON = 'copy-outline'
const SHARE_TEXT = 'Поделиться плейлистом'
const SEND_TEXT = 'Отправить ссылку'
const COPY_TEXT = 'Копировать ссылку'
const QR_SIZE = 220
// The white QR card is the widest element; the column matches its outer width
// so the title and action rows align with the card's left edge. The modal frame
// keeps one uniform padding on all four sides around that block.
const QR_CARD_SIZE = QR_SIZE + 2 * INDENTS.medium
const MODAL_PADDING = INDENTS.high
const SHARE_MODAL_WIDTH = QR_CARD_SIZE + 2 * MODAL_PADDING
// Custom share URLs pack ~22 chars per sermon, so up to 200 sermons ≈ 4.4 KB. Past QR
// byte-mode capacity (~2953 bytes) the qrcode core throws during render — a crash on
// modal open. 1000 also keeps codes comfortably scannable; longer links fall back to
// the send/copy rows only.
const MAX_QR_URL_LENGTH = 1000

export const PlaylistShareModal = ({
  isVisible,
  onClose,
  onCopy,
  onShare,
  url,
}: {
  isVisible: boolean
  onClose: () => void
  onCopy: () => void
  onShare: () => void
  url: string
}) => {
  const { currentTheme } = useTheme()
  const copyButtonRef = useRef<null | ViewInstance>(null)
  const isQrVisible = url.length <= MAX_QR_URL_LENGTH

  // Opening the dialog moves focus onto «Копировать ссылку» (the close X is
  // never the target); the ring still renders only under keyboard modality.
  useEffect(() => {
    if (!isVisible || Platform.OS !== 'web') return
    focusDomNode(copyButtonRef.current)
  }, [isVisible])

  return (
    <Modal visible={isVisible} onBackdropPress={onClose} initialFocusRef={copyButtonRef}>
      <View style={styles.container}>
        <ModalHeader
          isFlush
          onClose={onClose}
          title={SHARE_TEXT}
          style={styles.header}
          titleStyle={styles.title}
        />

        {isQrVisible && (
          <OnboardingTarget id='playlist.share-modal-qr'>
            <View style={styles.qrCard}>
              <QRCode value={url} size={QR_SIZE} color='#000000' backgroundColor='#ffffff' />
            </View>
          </OnboardingTarget>
        )}

        {isShareSupported && (
          <PlaylistMenuRow
            isFlush
            text={SEND_TEXT}
            onPress={onShare}
            onboardingTargetId='playlist.share-modal-send'
            icon={<Ionicons size={ICON_SIZE} name={SEND_ICON} color={currentTheme.icon} />}
          />
        )}

        <PlaylistMenuRow
          isFlush
          text={COPY_TEXT}
          onPress={onCopy}
          ref={copyButtonRef}
          onboardingTargetId='playlist.share-modal-copy'
          icon={<Ionicons size={ICON_SIZE} name={COPY_ICON} color={currentTheme.icon} />}
        />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    paddingBottom: MODAL_PADDING,
    paddingHorizontal: MODAL_PADDING,
    paddingTop: MODAL_PADDING,
    width: SHARE_MODAL_WIDTH,
  },
  header: { paddingTop: 0 },
  qrCard: {
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderRadius: RADIUSES.high,
    marginBottom: INDENTS.medium,
    padding: INDENTS.medium,
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    paddingHorizontal: 0,
  },
})
