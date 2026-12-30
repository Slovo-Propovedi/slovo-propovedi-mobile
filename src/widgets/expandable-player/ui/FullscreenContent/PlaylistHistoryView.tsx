import { useAtom } from '@reatom/npm-react'
import { memo, useMemo } from 'react'
import { View } from 'react-native'
import { getEntrySermon, historyAtom } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { selectHistoryPageEntries } from '../../lib/selectHistoryPageEntries'
import { buildHistoryPageRow } from './buildHistoryPageRow'
import { PlaylistHistoryBand } from './PlaylistHistoryBand'
import { PlaylistHistoryEmptyState } from './PlaylistHistoryEmptyState'
import { PlaylistHistoryList } from './PlaylistHistoryList'
import { playlistHistoryStyles } from './PlaylistHistoryView.styles'
import { useHistoryPageActions } from './useHistoryPageActions'
import { type HistoryListRow } from './useHistoryPageRowRenderer'

const CLEAR_TITLE = 'Очистить историю?'
const CLEAR_MESSAGE =
  'Вся история прослушивания будет удалена. Прогресс прослушивания проповедей сбросится.'
const CLEAR_CONFIRM_TEXT = 'Очистить'

const PlaylistHistoryViewContent = ({
  audioId,
  blurhash,
  historyScrollY,
  insets,
  isHistoryReady,
  isShown = false,
  isWide = false,
  morphProgress,
  onBackToQueue,
}: {
  audioId?: string
  blurhash?: null | string
  historyScrollY: React.ComponentProps<typeof PlaylistHistoryList>['historyScrollY']
  insets: { left: number; right: number; top: number }
  isHistoryReady: boolean
  isShown?: boolean
  isWide?: boolean
  morphProgress?: React.ComponentProps<typeof PlaylistHistoryBand>['morphProgress']
  onBackToQueue: () => void
}) => {
  const [entries] = useAtom(historyAtom)
  const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
  const isNonTouch = useNonTouchPlatform()
  const hasHistoryEntries = entries.some(entry => {
    const sermon = getEntrySermon(entry)
    return sermon !== null && sermon.id !== audioId
  })
  const rows = useMemo<HistoryListRow[]>(
    () =>
      !isHistoryReady
        ? []
        : selectHistoryPageEntries(entries, audioId).flatMap(entry => {
            const row = buildHistoryPageRow(entry)
            return row ? [{ entry, row }] : []
          }),
    [audioId, entries, isHistoryReady],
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
      isWide={isWide}
      blurhash={blurhash}
      onClear={openClearDialog}
      showBackToQueue={isNonTouch}
      morphProgress={morphProgress}
      onBackToQueue={onBackToQueue}
      clearDisabled={!hasHistoryEntries}
    />
  )
  const body =
    isHistoryReady && rows.length > 0 ? (
      <PlaylistHistoryList
        band={band}
        rows={rows}
        isShown={isShown}
        cacheTrigger={cacheTrigger}
        historyScrollY={historyScrollY}
        onPress={entry => void handlePress(entry)}
      />
    ) : (
      <PlaylistHistoryEmptyState band={band} showEmptyText={isHistoryReady} />
    )

  return (
    <View style={playlistHistoryStyles.container}>
      {body}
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
 * the same play-from-history choice flow as the history screen. The list
 * subtree mounts only once `isHistoryReady` turns true (after the queue morph
 * settles): before that the page shows its band and a blank body so the queue
 * opens without preparing the history rows at the same moment.
 * @param root0 - Page props.
 * @param root0.audioId - Id of the currently playing sermon (excluded).
 * @param root0.blurhash - Resolved artwork BlurHash for the band copy.
 * @param root0.historyScrollY - Live scroll offset for the pager gesture.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isHistoryReady - Whether the history list subtree may mount.
 * @param root0.isShown - Whether the settled pager currently shows this page.
 * @param root0.onBackToQueue - Returns the pager to the queue page.
 */
export const PlaylistHistoryView = memo(PlaylistHistoryViewContent)
