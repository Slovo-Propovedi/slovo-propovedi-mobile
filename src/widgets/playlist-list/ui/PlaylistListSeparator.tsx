import { View } from 'react-native'
import { getListItemCardArtworkSize } from 'entities/list-item'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'

// The separator starts at the playlist text column: row margin (12) + card
// padding (12) + cover + cover gap (16) = cover + 40.
const TEXT_COLUMN_OFFSET = INDENTS.middle + INDENTS.middle + INDENTS.medium

export const PlaylistListSeparator = () => {
  const { currentTheme } = useTheme()
  const baseWidth = useLayoutBaseWidth()
  const dividerLeftOffset = getListItemCardArtworkSize(baseWidth) + TEXT_COLUMN_OFFSET

  return (
    <View
      style={{
        backgroundColor: currentTheme.surface,
        height: 1,
        marginLeft: dividerLeftOffset,
        marginVertical: INDENTS.low,
      }}
    />
  )
}
