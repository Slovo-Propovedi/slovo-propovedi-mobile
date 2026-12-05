import { Text } from 'react-native'
import { type APITypes } from 'shared/api'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

/**
 * Read-only original image dimensions under the file name, e.g. «1024 × 768».
 * Hidden while the server has no dimensions (covers saved before the 0.24.6
 * backfill), following the screen's pattern of omitting unknown values.
 * @param props - Loaded cover with its original image dimensions.
 * @param props.cover - Server-reported original width and height.
 */
export const CoverDimensions = ({
  cover,
}: {
  cover: Pick<APITypes.CoverDto, 'imageHeight' | 'imageWidth'>
}) => {
  const { currentTheme } = useTheme()

  if (cover.imageHeight === null || cover.imageWidth === null) return null

  return (
    <Text style={[styles.fileCaption, { color: currentTheme.textMuted }]}>
      {`${cover.imageWidth} × ${cover.imageHeight}`}
    </Text>
  )
}
