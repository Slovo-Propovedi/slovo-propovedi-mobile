import { useAtom } from '@reatom/npm-react'
import { useNavigation } from 'expo-router'
import { useCallback, useLayoutEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useAddToPlaylistModal } from 'features/add-to-playlist'
import { type OfflineSermonItem, useOfflineSermons } from 'features/offline-sermons'
import { OnboardingTarget } from 'features/onboarding'
import { usePlaybackChoice } from 'features/playback-choice'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { sermonCachingEnabledAtom } from 'entities/offline-cache'
import { isPlayingAtom } from 'entities/player'
import { createTracksListStyles, TracksListSkeleton } from 'entities/track-list'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { buildOfflinePlaylist } from '../lib/offlinePlaylist'
import { useOfflineListFocus } from '../lib/useOfflineListFocus'
import { OFFLINE_PLAYBACK_ERROR_MESSAGE, usePlayAllOffline } from '../lib/usePlayAllOffline'
import { OfflineEmptyState } from './OfflineEmptyState'
import { OfflineHeaderActions } from './OfflineHeaderActions'
import { OfflineRow } from './OfflineRow'
import { OfflineSeparator } from './OfflineSeparator'

// Cap rows mounted on first paint and per batch: each row runs its own
// subscriptions and a native file check, so a large window lands in one wave.
const INITIAL_ROWS_TO_RENDER = 8
const ROWS_PER_BATCH = 8
const LIST_WINDOW_SIZE = 7
const OFFLINE_LIST_LABEL = 'Плейлист всех скачанных проповедей'
const OFFLINE_ORIGIN_LABEL = 'Плейлист, из которого добавлено в офлайн'

const styles = StyleSheet.create({
  skeletonList: {
    paddingTop: INDENTS.low,
  },
})

export const OfflineScreen = () => {
  const { currentTheme } = useTheme()
  const navigation = useNavigation()
  const { isLoading, items } = useOfflineSermons()
  const [isPlaying] = useAtom(isPlayingAtom)
  const [isCachingEnabled] = useAtom(sermonCachingEnabledAtom)
  const { bottomChromeHeight } = useScreenChromePadding()
  const isBarCollapseSuspended = useIsBarCollapseSuspended()
  const { onScroll } = useBarCollapseOnScroll({
    isSuspended: isBarCollapseSuspended,
  })
  const tracksListStyles = createTracksListStyles(currentTheme)
  const { modal, openAddToPlaylist } = useAddToPlaylistModal()
  const getOfflinePlaylist = useCallback(() => buildOfflinePlaylist(items), [items])
  const playAll = usePlayAllOffline(items)
  const isPlayAllDisabled = items.length === 0
  const { dialog, openChoice } = usePlaybackChoice({
    errorMessage: OFFLINE_PLAYBACK_ERROR_MESSAGE,
    getFallbackPlaylist: getOfflinePlaylist,
    getOfflinePlaylist,
    offlineLabel: OFFLINE_LIST_LABEL,
    originLabel: OFFLINE_ORIGIN_LABEL,
  })
  const { containerProps, getRowFocus, setListRef } = useOfflineListFocus(items.length)

  const handlePlayPress = useCallback(
    (item: OfflineSermonItem) => openChoice(item.sermon, item.playlist),
    [openChoice],
  )

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <OfflineHeaderActions onPlayAll={playAll} isPlayAllDisabled={isPlayAllDisabled} />
      ),
    })
    return () => {
      navigation.setOptions({ headerRight: undefined })
    }
  }, [isPlayAllDisabled, navigation, playAll])

  if (isLoading && items.length === 0)
    return (
      <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
        <View style={tracksListStyles.container}>
          <View style={styles.skeletonList}>
            <TracksListSkeleton />
          </View>
        </View>
      </InsetSyncView>
    )

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <View style={tracksListStyles.container} {...containerProps}>
        <OnboardingTarget id='offline.rows' style={{ flex: 1 }}>
          <Animated.FlatList
            data={items}
            ref={setListRef}
            onScroll={onScroll}
            scrollEventThrottle={16}
            windowSize={LIST_WINDOW_SIZE}
            maxToRenderPerBatch={ROWS_PER_BATCH}
            keyExtractor={item => item.sermon.id}
            ItemSeparatorComponent={OfflineSeparator}
            initialNumToRender={INITIAL_ROWS_TO_RENDER}
            ListEmptyComponent={<OfflineEmptyState isCachingEnabled={isCachingEnabled} />}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: items.length === 0 ? 'center' : undefined,
              paddingBottom: bottomChromeHeight + INDENTS.low,
            }}
            renderItem={({ index, item }) => (
              <OfflineRow
                item={item}
                isPlaying={isPlaying}
                onPress={handlePlayPress}
                listFocus={getRowFocus(index)}
                onAddToPlaylist={openAddToPlaylist}
              />
            )}
          />
        </OnboardingTarget>
        {dialog}
        {modal}
      </View>
    </InsetSyncView>
  )
}
