import { useLocalSearchParams, usePathname } from 'expo-router'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import { useScreenTransitionTracking } from 'shared/routing'
import { useHeaderTitle } from 'shared/routing/useHeaderTitle'
import { BlurBackdrop, EmptyState } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { parseArtist } from '../lib/parseArtist'
import { usePreacherSermons } from '../lib/usePreacherSermons'
import { PreacherSermonsList } from './PreacherSermonsList'

const INVALID_ARTIST_MESSAGE = 'Проповедник не найден'

export const PreacherScreen = () => {
  const { artist: artistParam } = useLocalSearchParams<{ artist?: string }>()
  // The blur target is keyed by the CURRENT path: the screen is mounted from
  // both the listen stack and the search route, and the chrome resolves the
  // target by `usePathname()`.
  const pathname = usePathname()
  const artist = parseArtist(artistParam)
  const setHeaderTitle = useHeaderTitle()
  useScreenTransitionTracking()
  const { currentTheme } = useTheme()
  const { hasMore, isLoading, isLoadingMore, items, loadMore, loadMoreFailed } = usePreacherSermons(
    artist ?? '',
  )

  useEffect(() => {
    if (artist) setHeaderTitle(artist)
  }, [artist, setHeaderTitle])

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <BlurBackdrop routeKey={pathname}>
        <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
          {artist ? (
            <PreacherSermonsList
              items={items}
              hasMore={hasMore}
              loadMore={loadMore}
              isLoading={isLoading}
              isLoadingMore={isLoadingMore}
              loadMoreFailed={loadMoreFailed}
            />
          ) : (
            <EmptyState message={INVALID_ARTIST_MESSAGE} />
          )}
        </View>
      </BlurBackdrop>
    </InsetSyncView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
})
