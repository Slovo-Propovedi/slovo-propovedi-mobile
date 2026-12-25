import { Text, View } from 'react-native'
import { COLORS, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { playlistHistoryStyles } from './PlaylistHistoryView.styles'

const EMPTY_HISTORY_TEXT = 'История пуста'

/**
 * Empty area of the history page: the pinned history band above the blank body
 * that holds the empty-history line once the page is prewarmed. Until then the
 * body stays blank, so a reveal before prewarm shows the band and fills in
 * place instead of blocking the pull on a cold list.
 * @param root0 - Empty-state props.
 * @param root0.band - Pinned history band element.
 * @param root0.showEmptyText - Whether the empty-history line should show.
 */
export const PlaylistHistoryEmptyState = ({
  band,
  showEmptyText,
}: {
  band: React.ReactElement
  showEmptyText: boolean
}) => (
  <View style={playlistHistoryStyles.emptyContainer}>
    {band}
    <View style={playlistHistoryStyles.emptyBody}>
      {showEmptyText ? (
        <Text
          style={[
            playlistHistoryStyles.emptyText,
            { color: withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA) },
          ]}
        >
          {EMPTY_HISTORY_TEXT}
        </Text>
      ) : null}
    </View>
  </View>
)
