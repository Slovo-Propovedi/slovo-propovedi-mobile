import { Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { COLORS, useTheme } from 'shared/ui/theme'
import { formatFileSize, getMediaFileKind, getMediaKindLabel } from '../lib/fileKind'
import { styles } from './styles'

const USED_BADGE = 'используется'

// Flat file row for the tools screen: kind badge, name, size and the "used"
// marker. Presentation is inherited from the old media catalog list.
export const FileRow = ({ file }: { file: APITypes.FileMetadataDto }) => {
  const { currentTheme } = useTheme()
  const kind = getMediaFileKind(file.fileName)

  return (
    <View style={[styles.fileRow, { backgroundColor: currentTheme.surface }]}>
      <View
        style={[
          styles.orphanBadge,
          { backgroundColor: kind === 'audio' ? currentTheme.primary : COLORS.disabled },
        ]}
      >
        <Text style={[styles.orphanBadgeText, { color: currentTheme.text }]}>
          {getMediaKindLabel(kind)}
        </Text>
      </View>
      <View style={styles.orphanInfo}>
        <Text numberOfLines={1} style={[styles.orphanName, { color: currentTheme.text }]}>
          {file.fileName}
        </Text>
        <Text style={[styles.orphanMeta, { color: currentTheme.textMuted }]}>
          {formatFileSize(file.size)}
        </Text>
      </View>
      {file.used ? (
        <Text style={[styles.usedBadge, { color: currentTheme.primary }]}>{USED_BADGE}</Text>
      ) : null}
    </View>
  )
}
