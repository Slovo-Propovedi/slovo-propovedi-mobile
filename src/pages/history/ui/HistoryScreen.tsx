import { useAtom } from '@reatom/npm-react'
import { useNavigation } from 'expo-router'
import { useCallback, useLayoutEffect } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useAddToPlaylistModal } from 'features/add-to-playlist'
import { OnboardingHelpRow, OnboardingTarget, useTourScrollable } from 'features/onboarding'
import { usePlaybackChoice } from 'features/playback-choice'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import {
  getEntrySermon,
  historyAtom,
  isHistoryLoadedAtom,
  type ListeningHistoryEntry,
} from 'entities/listening-history'
import { currentAudioAtom, isPlayingAtom } from 'entities/player'
import { createTracksListStyles } from 'entities/track-list'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { resolveEntryFallbackPlaylist } from '../lib/resolveEntryFallbackPlaylist'
import { useHistoryListFocus } from '../lib/useHistoryListFocus'
import { HistoryEmptyState } from './HistoryEmptyState'
import { HistoryHeaderMenu } from './HistoryHeaderMenu'
import { HistoryRow } from './HistoryRow'
import { HistorySeparator } from './HistorySeparator'
import { HistorySkeleton } from './HistorySkeleton'

const PLAYBACK_ERROR_MESSAGE = 'Не удалось воспроизвести проповедь из истории'
const PLAYBACK_ORIGIN_LABEL = 'Плейлист, в котором было прослушано'

export const HistoryScreen = () => {
  const { currentTheme } = useTheme()
  const navigation = useNavigation()
  const [entries] = useAtom(historyAtom)
  const [isHistoryLoaded] = useAtom(isHistoryLoadedAtom)
  const [currentAudio] = useAtom(currentAudioAtom)
  const [isPlaying] = useAtom(isPlayingAtom)
  const { bottomChromeHeight } = useScreenChromePadding()
  const isBarCollapseSuspended = useIsBarCollapseSuspended()
  const { onScroll } = useBarCollapseOnScroll({
    isSuspended: isBarCollapseSuspended,
  })
  const tracksListStyles = createTracksListStyles(currentTheme)
  const { modal, openAddToPlaylist } = useAddToPlaylistModal()
  const { dialog, openChoice } = usePlaybackChoice({
    errorMessage: PLAYBACK_ERROR_MESSAGE,
    getFallbackPlaylist: resolveEntryFallbackPlaylist,
    originLabel: PLAYBACK_ORIGIN_LABEL,
  })
  const tourScrollableRef = useTourScrollable()
  const { containerProps, getRowFocus, setListRef } = useHistoryListFocus(
    entries.length,
    tourScrollableRef,
  )

  const handlePress = useCallback(
    async (entry: ListeningHistoryEntry) => {
      const sermon = getEntrySermon(entry)
      if (!sermon) return
      // Resolve the playlist first; a rejected resolve (storage read) degrades to the snapshot.
      const playlistLookup = resolveEntryFallbackPlaylist(sermon, entry.playlist)
      const resolved = await playlistLookup.catch(() => undefined)
      openChoice(sermon, resolved ?? entry.playlist)
    },
    [openChoice],
  )

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <OnboardingHelpRow>
          <OnboardingTarget id='history.header-menu'>
            <HistoryHeaderMenu />
          </OnboardingTarget>
        </OnboardingHelpRow>
      ),
    })
    return () => navigation.setOptions({ headerRight: undefined })
  }, [navigation])

  if (!isHistoryLoaded && entries.length === 0)
    return (
      <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
        <HistorySkeleton containerStyle={tracksListStyles.container} />
      </InsetSyncView>
    )

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <View style={tracksListStyles.container} {...containerProps}>
        <OnboardingTarget id='history.rows' style={{ flex: 1 }}>
          <Animated.FlatList
            data={entries}
            ref={setListRef}
            onScroll={onScroll}
            scrollEventThrottle={16}
            ItemSeparatorComponent={HistorySeparator}
            ListEmptyComponent={<HistoryEmptyState />}
            keyExtractor={item => getEntrySermon(item)?.id ?? `${item.lastPlayedAt}`}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: entries.length === 0 ? 'center' : undefined,
              paddingBottom: bottomChromeHeight + INDENTS.low,
            }}
            renderItem={({ index, item }) => {
              const sermonId = getEntrySermon(item)?.id
              const isCurrentAudio = sermonId !== undefined && currentAudio?.id === sermonId
              return (
                <HistoryRow
                  entry={item}
                  onPress={handlePress}
                  isPlaying={isCurrentAudio}
                  listFocus={getRowFocus(index)}
                  onAddToPlaylist={openAddToPlaylist}
                  isAudioPlaying={isCurrentAudio && isPlaying}
                />
              )
            }}
          />
        </OnboardingTarget>
        {dialog}
        {modal}
      </View>
    </InsetSyncView>
  )
}
