import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { isShareSupported } from '../../lib/isShareSupported'
import { Modal } from '../modal'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { ShareLinkRow } from './ShareLinkRow'

const ICON_SIZE = 18
const SEND_ICON = 'share-outline'
const COPY_ICON = 'copy-outline'
const SEND_TEXT = 'Отправить ссылку'
const COPY_TEXT = 'Копировать ссылку'
const QR_SIZE = 220
// The white QR card is the widest element; the column matches its outer width
// so the title and action rows align with the card's left edge.
const QR_CARD_SIZE = QR_SIZE + 2 * INDENTS.medium
// Past QR byte-mode capacity (~2953 bytes) the qrcode core throws during render,
// crashing the modal on open; 1000 also keeps codes comfortably scannable.
// Longer links fall back to the send/copy rows only.
const MAX_QR_URL_LENGTH = 1000

export const ShareLinkModal = ({
  isVisible,
  onClose,
  onCopy,
  onShare,
  title,
  url,
}: {
  isVisible: boolean
  onClose: () => void
  onCopy: () => void
  onShare: () => void
  title: string
  url: string
}) => {
  const { currentTheme } = useTheme()
  const isQrVisible = url.length <= MAX_QR_URL_LENGTH

  return (
    <Modal visible={isVisible} onBackdropPress={onClose}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{title}</Text>

        {isQrVisible && (
          <View style={styles.qrCard}>
            <QRCode value={url} size={QR_SIZE} color='#000000' backgroundColor='#ffffff' />
          </View>
        )}

        {isShareSupported && (
          <ShareLinkRow
            text={SEND_TEXT}
            onPress={onShare}
            icon={<Ionicons size={ICON_SIZE} name={SEND_ICON} color={currentTheme.icon} />}
          />
        )}

        <ShareLinkRow
          text={COPY_TEXT}
          onPress={onCopy}
          icon={<Ionicons size={ICON_SIZE} name={COPY_ICON} color={currentTheme.icon} />}
        />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    paddingBottom: INDENTS.medium,
    paddingTop: INDENTS.medium,
    width: QR_CARD_SIZE,
  },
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
    paddingBottom: INDENTS.medium,
    paddingHorizontal: 0,
    paddingTop: INDENTS.low,
  },
})
