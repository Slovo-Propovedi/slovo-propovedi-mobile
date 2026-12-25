import { usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useMemo, useRef } from 'react'
import { ActivityIndicator, type FlatList, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { BlurBackdrop, EmptyState, webScrollHostProps } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { useListenNavigation } from '../../listen/lib/useListenNavigation'
import { getPlaylistPreachers, type PlaylistPreacher } from '../../playlist/lib/playlistPreachers'
import { usePlaylistScreenSource } from '../../playlist/lib/usePlaylistScreenSource'
import { PlaylistPreacherRow } from './PlaylistPreacherRow'

const EMPTY_MESSAGE = 'В этом плейлисте нет проповедников'

export const PlaylistPreachersScreen = () => {
  const pathname = usePathname()
  const { currentTheme, isLight } = useTheme()
  const { bottomChromeHeight } = useScreenChromePadding()
  const { isLoading, playlist } = usePlaylistScreenSource()
  const { navigateToPreacherPlaylist } = useListenNavigation()
  const preachers = useMemo(() => getPlaylistPreachers(playlist?.sermons ?? []), [playlist])
  const listRef = useRef<FlatList<PlaylistPreacher>>(null)
  const { containerProps, getRowFocus, handleScrollToIndexFailed } = useListFocusRows({
    elementCount: preachers.length,
    elementsPerRow: 1,
    enableHeaderFocusEscape: true,
    listRef,
  })

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <BlurBackdrop routeKey={pathname}>
        <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
          <StatusBar style={isLight ? 'dark' : 'light'} />
          <View {...containerProps} style={styles.container}>
            <Animated.FlatList
              {...webScrollHostProps()}
              ref={listRef}
              data={preachers}
              keyExtractor={preacher => preacher.artist}
              onScrollToIndexFailed={handleScrollToIndexFailed}
              contentContainerStyle={{ paddingBottom: bottomChromeHeight + INDENTS.low }}
              ListEmptyComponent={
                isLoading ? (
                  <ActivityIndicator size='large' color={currentTheme.primary} />
                ) : (
                  <EmptyState message={EMPTY_MESSAGE} />
                )
              }
              renderItem={({ index, item }) => (
                <PlaylistPreacherRow
                  preacher={item}
                  listFocus={getRowFocus(index)}
                  onPress={() => navigateToPreacherPlaylist(item.artist)}
                />
              )}
            />
          </View>
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
})
