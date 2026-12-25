import { useAtom } from '@reatom/npm-react'
import { memo, useMemo } from 'react'
import { Text, View } from 'react-native'
import { historyAtom } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { COLORS, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { selectHistoryPageEntries } from '../../lib/selectHistoryPageEntries'
import { buildHistoryPageRow } from './buildHistoryPageRow'
import { PlaylistHistoryBand } from './PlaylistHistoryBand'
import { PlaylistHistoryList } from './PlaylistHistoryList'
import { playlistHistoryStyles } from './PlaylistHistoryView.styles'
import { useHistoryPageActions } from './useHistoryPageActions'
import { type HistoryListRow } from './useHistoryPageRowRenderer'

const EMPTY_HISTORY_TEXT = 'История пуста'
const CLEAR_TITLE = 'Очистить историю?'
const CLEAR_MESSAGE =
  'Вся история прослушивания будет удалена. Прогресс прослушивания проповедей сбросится.'
const CLEAR_CONFIRM_TEXT = 'Очистить'

const PlaylistHistoryViewContent = ({
  audioId,
  blurhash,
  historyScrollY,
  insets,
  onBackToQueue,
}: {
  audioId?: string
  blurhash?: null | string
  historyScrollY: React.ComponentProps<typeof PlaylistHistoryList>['historyScrollY']
  insets: { left: number; right: number; top: number }
  onBackToQueue: () => void
}) => {
  const [entries] = useAtom(historyAtom)
  const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
  const isNonTouch = useNonTouchPlatform()
  const rows = useMemo<HistoryListRow[]>(
    () =>
      selectHistoryPageEntries(entries, audioId).flatMap(entry => {
        const row = buildHistoryPageRow(entry)
        return row ? [{ entry, row }] : []
      }),
    [audioId, entries],
  )
  const {
    clearDialogVisible,
    closeClearDialog,
    confirmClear,
    dialog,
    handlePress,
    openClearDialog,
  } = useHistoryPageActions()
  const band = (
    <PlaylistHistoryBand
      insets={insets}
      blurhash={blurhash}
      scrollY={historyScrollY}
      onClear={openClearDialog}
      showBackToQueue={isNonTouch}
      onBackToQueue={onBackToQueue}
      clearDisabled={rows.length === 0}
    />
  )

  return (
    <View style={playlistHistoryStyles.container}>
      {rows.length === 0 ? (
        <View style={playlistHistoryStyles.emptyContainer}>
          {band}
          <View style={playlistHistoryStyles.emptyBody}>
            <Text
              style={[
                playlistHistoryStyles.emptyText,
                { color: withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA) },
              ]}
            >
              {EMPTY_HISTORY_TEXT}
            </Text>
          </View>
        </View>
      ) : (
        <PlaylistHistoryList
          band={band}
          rows={rows}
          cacheTrigger={cacheTrigger}
          historyScrollY={historyScrollY}
          onPress={entry => void handlePress(entry)}
        />
      )}
      {dialog}
      <ConfirmDialog
        title={CLEAR_TITLE}
        message={CLEAR_MESSAGE}
        onConfirm={confirmClear}
        onCancel={closeClearDialog}
        visible={clearDialogVisible}
        confirmText={CLEAR_CONFIRM_TEXT}
      />
    </View>
  )
}

/**
 * History page of the fullscreen queue pager: stored history newest first
 * with the current sermon excluded, the shared sticky band with «Очистить»
 * (disabled while empty) and rows reusing the queue row. Tapping a row opens
 * the same play-from-history choice flow as the history screen.
 * @param root0 - Page props.
 * @param root0.audioId - Id of the currently playing sermon (excluded).
 * @param root0.blurhash - Resolved artwork BlurHash for the band copy.
 * @param root0.historyScrollY - Live scroll offset for the pager gesture.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.onBackToQueue - Returns the pager to the queue page.
 */
export const PlaylistHistoryView = memo(PlaylistHistoryViewContent)
