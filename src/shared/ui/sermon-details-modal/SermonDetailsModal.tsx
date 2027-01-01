import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { formatDurationText } from '../../lib/durationText'
import { Modal } from '../modal'
import { ModalHeader } from '../modal-header/ModalHeader'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS } from '../theme/themed'

const MODAL_PADDING = INDENTS.high
const EMPTY_MESSAGE = 'Нет информации'

interface SermonDetails {
  description?: string
  durationSeconds?: null | number
  preacher?: string
  scripture?: string
  title: string
}

/**
 * Read-only sermon info dialog for list rows: shows what is known about a
 * sermon without starting playback (description, preacher, scripture reference
 * and duration); absent fields are skipped.
 * @param props - Visibility, close handler and the sermon snapshot to display.
 * @param props.isVisible - Whether the dialog is shown.
 * @param props.onClose - Closes the dialog (backdrop, Escape, close X).
 * @param props.sermon - Sermon info; only `title` is required.
 */
export const SermonDetailsModal = ({
  isVisible,
  onClose,
  sermon,
}: {
  isVisible: boolean
  onClose: () => void
  sermon: SermonDetails
}) => {
  const { currentTheme } = useTheme()
  const facts: Array<{ label: string; value: string }> = []
  if (sermon.preacher) facts.push({ label: 'Проповедник', value: sermon.preacher })
  if (sermon.scripture) facts.push({ label: 'Писание', value: sermon.scripture })
  if (sermon.durationSeconds != null)
    facts.push({ label: 'Длительность', value: formatDurationText(sermon.durationSeconds) })
  const hasContent = Boolean(sermon.description) || facts.length > 0

  return (
    <Modal visible={isVisible} onBackdropPress={onClose}>
      <View style={styles.container}>
        <ModalHeader
          isFlush
          onClose={onClose}
          style={styles.header}
          titleStyle={styles.title}
          title={`Подробнее о проповеди „${sermon.title}“`}
        />
        <ScrollView contentContainerStyle={styles.content}>
          {hasContent ? (
            <>
              {sermon.description ? (
                <View>
                  <Text style={[styles.label, { color: currentTheme.textMuted }]}>Описание</Text>
                  <Text style={[styles.description, { color: currentTheme.text }]}>
                    {sermon.description}
                  </Text>
                </View>
              ) : null}
              {facts.map(fact => (
                <View key={fact.label}>
                  <Text style={[styles.label, { color: currentTheme.textMuted }]}>
                    {fact.label}
                  </Text>
                  <Text style={[styles.value, { color: currentTheme.text }]}>{fact.value}</Text>
                </View>
              ))}
            </>
          ) : (
            <Text style={[styles.empty, { color: currentTheme.textMuted }]}>{EMPTY_MESSAGE}</Text>
          )}
        </ScrollView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: MODAL_PADDING,
    paddingHorizontal: MODAL_PADDING,
    paddingTop: MODAL_PADDING,
    width: '100%',
  },
  content: { gap: INDENTS.medium },
  description: {
    fontSize: FONT_SIZES.base,
    lineHeight: FONT_SIZES.base * 1.5,
  },
  empty: {
    fontSize: FONT_SIZES.base,
    textAlign: 'center',
  },
  header: { paddingTop: 0 },
  label: {
    fontSize: FONT_SIZES.sm,
    letterSpacing: 1,
    marginBottom: INDENTS.lowest,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    paddingHorizontal: 0,
  },
  value: { fontSize: FONT_SIZES.base },
})
