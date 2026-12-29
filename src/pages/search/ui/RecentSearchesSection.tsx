import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import {
  clearSearchHistoryAction,
  removeSearchEntryAction,
  searchHistoryAtom,
} from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { useThemedScrollThumbRef } from 'shared/lib/scrollbar-tint'
import { webScrollHostProps } from 'shared/ui'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme'
import { RecentSearchesRows } from './RecentSearchesRows'
import { styles } from './RecentSearchesSection.styles'

const SECTION_TITLE = 'Недавние поиски'
const CLEAR_LABEL = 'Очистить'
const DIALOG_TITLE = 'Очистить историю поиска?'
const DIALOG_MESSAGE = 'Сохранённые недавние поиски будут удалены.'
const DIALOG_CONFIRM = 'Очистить'

export const RecentSearchesSection = ({
  onAddToPlaylist,
  onPress,
  rowGutter,
}: {
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: (sermon: SermonData) => void
  rowGutter?: number
}) => {
  const { currentTheme } = useTheme()
  const ctx = useCtx()
  const [history] = useAtom(searchHistoryAtom)
  const { bottomChromeSpaceStyle } = useScreenChromePadding()
  useIsBarCollapseSuspended()
  const { onContentSizeChange, onScroll } = useBarCollapseOnScroll()
  const scrollThumbRef = useThemedScrollThumbRef()
  const [isDialogVisible, setDialogVisible] = useState(false)

  const handleRemove = useCallback(
    (sermonId: string) => {
      void removeSearchEntryAction(ctx, sermonId)
    },
    [ctx],
  )

  // Stable per-sermon removers keep the memoized rows from re-rendering on
  // every unrelated parent render (e.g. the navigation commit mid-morph).
  const removeHandlers = useMemo(
    () =>
      new Map(
        history.map(entry => [entry.sermon.id, () => handleRemove(entry.sermon.id)] as const),
      ),
    [handleRemove, history],
  )

  // The dialog never steals the text focus itself: opening or closing it must
  // not touch the search field's focus state in any way.
  const handleOpenDialog = useCallback(() => {
    setDialogVisible(true)
  }, [])

  // Cancel, Android back and web Escape all dismiss through this path.
  const closeDialog = useCallback(() => {
    setDialogVisible(false)
  }, [])

  const handleConfirm = useCallback(() => {
    closeDialog()
    void clearSearchHistoryAction(ctx)
  }, [closeDialog, ctx])

  if (history.length === 0) return null

  return (
    <>
      <Animated.ScrollView
        {...webScrollHostProps()}
        onScroll={onScroll}
        ref={scrollThumbRef}
        scrollEventThrottle={16}
        keyboardDismissMode='on-drag'
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={styles.content}
        onContentSizeChange={onContentSizeChange}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: currentTheme.text }]}>{SECTION_TITLE}</Text>
          <PressableButton onPress={handleOpenDialog}>
            <Text style={[styles.clear, { color: currentTheme.primary }]}>{CLEAR_LABEL}</Text>
          </PressableButton>
        </View>
        <RecentSearchesRows
          entries={history}
          onPress={onPress}
          rowGutter={rowGutter}
          removeHandlers={removeHandlers}
          onAddToPlaylist={onAddToPlaylist}
        />
        <Animated.View style={bottomChromeSpaceStyle} />
      </Animated.ScrollView>
      <ConfirmDialog
        title={DIALOG_TITLE}
        onCancel={closeDialog}
        message={DIALOG_MESSAGE}
        onConfirm={handleConfirm}
        visible={isDialogVisible}
        confirmText={DIALOG_CONFIRM}
      />
    </>
  )
}
