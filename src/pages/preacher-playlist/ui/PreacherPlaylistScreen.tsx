import { useLocalSearchParams, usePathname } from 'expo-router'
import { useMemo } from 'react'
import { View } from 'react-native'
import { useScreenTransitionTracking } from 'shared/routing'
import { BlurBackdrop, EmptyState, FocusRingSurfaceProvider } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { PlaylistScreenContent } from '../../playlist/ui/PlaylistScreenContent'
import { createStyles, screenStyles } from '../../playlist/ui/styles'
import { parsePreacherTarget } from '../lib/parsePreacherTarget'
import { usePreacherPlaylistContent } from '../lib/usePreacherPlaylistContent'
import { usePreacherPlaylistSource } from '../lib/usePreacherPlaylistSource'
import { PreacherPlaylistLoadingFooter } from './PreacherPlaylistLoadingFooter'
import { PreacherPlaylistLoadingView } from './PreacherPlaylistLoadingView'

const INVALID_ARTIST_MESSAGE = 'Проповедник не найден'

/**
 * Preacher page: the playlist screen reused over a virtual playlist of the
 * preacher's sermons, without the hero buttons and the summary footer block.
 */
export const PreacherPlaylistScreen = () => {
  useScreenTransitionTracking()
  const pathname = usePathname()
  const { currentTheme, isLight } = useTheme()
  const { artist: artistParam, preacher: preacherParam } = useLocalSearchParams<{
    artist?: string
    preacher?: string
  }>()
  const target = parsePreacherTarget({ artist: artistParam, preacher: preacherParam })
  const {
    hasMore,
    isLoading,
    isLoadingMore,
    loadMore,
    playlist: resolvedPlaylist,
  } = usePreacherPlaylistSource(target)
  const content = usePreacherPlaylistContent(resolvedPlaylist, isLoading, isLight)
  const styles = useMemo(() => createStyles(currentTheme), [currentTheme])
  const isNotFound = target === null || (resolvedPlaylist === undefined && !isLoading)

  return (
    <BlurBackdrop routeKey={pathname}>
      {isNotFound ? (
        <View style={styles.centered}>
          <EmptyState message={INVALID_ARTIST_MESSAGE} />
        </View>
      ) : (
        <FocusRingSurfaceProvider backgroundColor={content.palette.bottomColor}>
          {isLoading ? (
            <PreacherPlaylistLoadingView content={content} theme={currentTheme} />
          ) : (
            <>
              <PlaylistScreenContent
                theme={currentTheme}
                isHeroControlsHidden
                modal={content.modal}
                title={content.title}
                isSummaryFooterHidden
                search={content.search}
                summary={content.summary}
                artwork={content.artwork}
                listRef={content.listRef}
                palette={content.palette}
                blurhash={content.blurhash}
                dialog={content.renderDialog()}
                renderItem={content.renderItem}
                imageWidth={content.imageWidth}
                cacheStatus={content.cacheStatus}
                description={content.description}
                imageHeight={content.imageHeight}
                onActionFocus={content.onActionFocus}
                statusBarStyle={content.statusBarStyle}
                onHeaderLayout={content.onHeaderLayout}
                onScrollToList={content.onScrollToList}
                onPressPlayAll={content.onPressPlayAll}
                listStyle={screenStyles.transparentList}
                onContainerFocus={content.onContainerFocus}
                isPlayAllDisabled={content.isPlayAllDisabled}
                onEndReached={() => {
                  if (hasMore && !isLoadingMore) void loadMore()
                }}
              />
              {isLoadingMore ? <PreacherPlaylistLoadingFooter /> : null}
            </>
          )}
          {content.floatingHeader}
        </FocusRingSurfaceProvider>
      )}
    </BlurBackdrop>
  )
}
