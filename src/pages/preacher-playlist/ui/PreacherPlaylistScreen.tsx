import { useLocalSearchParams, usePathname } from 'expo-router'
import { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import { useScreenTransitionTracking } from 'shared/routing'
import { useHeaderTitle } from 'shared/routing/useHeaderTitle'
import { BlurBackdrop, EmptyState, FocusRingSurfaceProvider } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { EMPTY_PLAYLIST } from '../../playlist/lib/emptyPlaylist'
import { PlaylistScreenContent } from '../../playlist/ui/PlaylistScreenContent'
import { PlaylistStatusView } from '../../playlist/ui/PlaylistStatusView'
import { createStyles, screenStyles } from '../../playlist/ui/styles'
import { parseArtist } from '../../preacher/lib/parseArtist'
import { usePreacherPlaylistContent } from '../lib/usePreacherPlaylistContent'
import { usePreacherPlaylistSource } from '../lib/usePreacherPlaylistSource'

const INVALID_ARTIST_MESSAGE = 'Проповедник не найден'

/**
 * Preacher page: the playlist screen reused over a virtual playlist of the
 * preacher's sermons, without the hero buttons and the summary footer block.
 */
export const PreacherPlaylistScreen = () => {
  useScreenTransitionTracking()
  const pathname = usePathname()
  const { currentTheme, isLight } = useTheme()
  const { artist: artistParam } = useLocalSearchParams<{ artist?: string }>()
  const artist = parseArtist(artistParam)
  const setHeaderTitle = useHeaderTitle()
  const { isLoading, playlist: resolvedPlaylist } = usePreacherPlaylistSource(artist ?? '')
  const playlist = resolvedPlaylist ?? EMPTY_PLAYLIST
  const content = usePreacherPlaylistContent(playlist, isLoading, isLight)
  const styles = useMemo(() => createStyles(currentTheme), [currentTheme])

  useEffect(() => {
    if (artist) setHeaderTitle(artist)
  }, [artist, setHeaderTitle])

  return (
    <BlurBackdrop routeKey={pathname}>
      {artist === null ? (
        <View style={styles.centered}>
          <EmptyState message={INVALID_ARTIST_MESSAGE} />
        </View>
      ) : (
        <FocusRingSurfaceProvider
          backgroundColor={isLoading ? undefined : content.palette.bottomColor}
        >
          {isLoading ? (
            <PlaylistStatusView
              styles={styles}
              notFound={false}
              theme={currentTheme}
              statusBarStyle={content.statusBarStyle}
            />
          ) : (
            <PlaylistScreenContent
              theme={currentTheme}
              isHeroControlsHidden
              modal={content.modal}
              title={content.title}
              isSummaryFooterHidden
              search={content.search}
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
            />
          )}
          {content.floatingHeader}
        </FocusRingSurfaceProvider>
      )}
    </BlurBackdrop>
  )
}
