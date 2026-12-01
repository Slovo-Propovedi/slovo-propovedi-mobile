import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import {
  clearSearchHistoryAction,
  removeSearchEntryAction,
  searchHistoryAtom,
} from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { RecentSearchesRows } from './RecentSearchesRows'

const SECTION_TITLE = 'Недавние поиски'
const CLEAR_LABEL = 'Очистить'
const DIALOG_TITLE = 'Очистить историю поиска?'
const DIALOG_MESSAGE = 'Сохранённые недавние поиски будут удалены.'
const DIALOG_CONFIRM = 'Очистить'

export const RecentSearchesSection = ({
  onAddToPlaylist,
  onPress,
}: {
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: (sermon: SermonData) => void
}) => {
  const { currentTheme } = useTheme()
  const ctx = useCtx()
  const [history] = useAtom(searchHistoryAtom)
  const { bottomChromeSpaceStyle } = useScreenChromePadding()
  const { onContentSizeChange, onScroll } = useBarCollapseOnScroll({
    isSuspended: useIsBarCollapseSuspended(),
  })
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
        onScroll={onScroll}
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

const styles = StyleSheet.create({
  clear: {
    fontSize: FONT_SIZES.h3,
    fontWeight: '400',
  },
  content: {
    paddingTop: INDENTS.low,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.middle,
  },
  title: {
    fontSize: FONT_SIZES.h3,
    fontWeight: '700',
  },
})
