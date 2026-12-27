import { StatusBar } from 'expo-status-bar'
import { ScrollView, View } from 'react-native'
import { TracksListSkeleton } from 'entities/track-list'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, type ThemeColors } from 'shared/ui/theme'
import { PlaylistBackground } from '../../playlist/ui/PlaylistBackground'
import { PlaylistScreenHeader } from '../../playlist/ui/PlaylistScreenHeader'
import { screenStyles } from '../../playlist/ui/styles'
import { type PreacherPlaylistContent } from '../lib/usePreacherPlaylistContent'

const SKELETON_ROWS = 6

/**
 * First-frame state of the preacher page: the real hero header paints at once,
 * with the track-list skeleton rows below it while the first sermon page loads.
 * @param props - Preacher page content wiring and active theme.
 * @param props.content - Header, palette and dialog wiring shared with the loaded view.
 * @param props.theme - Active theme fallback colors.
 */
export const PreacherPlaylistLoadingView = ({
  content,
  theme,
}: {
  content: PreacherPlaylistContent
  theme: ThemeColors
}) => {
  const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES} backgroundColor={content.palette.bottomColor}>
      <View style={screenStyles.page}>
        <PlaylistBackground backgroundColor={content.palette.bottomColor} />
        <StatusBar style={content.statusBarStyle} />
        <ScrollView
          style={screenStyles.transparentList}
          contentContainerStyle={{
            paddingBottom: bottomChromeHeight + INDENTS.low,
            paddingTop: topChromeHeight,
          }}
        >
          <PlaylistScreenHeader
            theme={theme}
            isHeroControlsHidden
            title={content.title}
            artwork={content.artwork}
            palette={content.palette}
            blurhash={content.blurhash}
            playlistTitle={content.title}
            imageWidth={content.imageWidth}
            cacheStatus={content.cacheStatus}
            description={content.description}
            imageHeight={content.imageHeight}
            onLayout={content.onHeaderLayout}
            onActionFocus={content.onActionFocus}
            onPressPlayAll={content.onPressPlayAll}
            onScrollToList={content.onScrollToList}
            contentPull={content.search.contentPull}
            tracksData={content.search.allTracksData}
            reserveHeight={content.search.reserveHeight}
            isPlayAllDisabled={content.isPlayAllDisabled}
            headerImageHeight={content.search.headerImageHeight}
          />
          <TracksListSkeleton rowCount={SKELETON_ROWS} />
        </ScrollView>
        {content.modal}
        {content.renderDialog()}
      </View>
    </InsetSyncView>
  )
}
