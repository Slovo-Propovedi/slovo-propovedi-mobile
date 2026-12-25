import { StatusBar } from 'expo-status-bar'
import { View } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { PlaylistBackground } from './PlaylistBackground'
import { type PlaylistScreenContentProps } from './PlaylistScreenContent.types'
import { PlaylistScreenHeader } from './PlaylistScreenHeader'
import { PlaylistTrackList } from './PlaylistTrackList'
import { screenStyles } from './styles'
import { useHeaderBlockHeight } from './useHeaderBlockHeight'
/**
 * Loaded playlist content: hero header, track list, search pill and the screen dialogs.
 * @param props - Hero metadata, list wiring and palette-derived page colors.
 * @param props.artwork - Playlist artwork URI.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.cacheStatus - Shared cache-status snapshot for the hero tracks.
 * @param props.description - Playlist description, if any.
 * @param props.dialog - Screen confirmation dialog element.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.isHeroControlsHidden - Hides the hero action buttons row.
 * @param props.isPlayAllDisabled - Whether there is no playable target.
 * @param props.isSummaryFooterHidden - Hides the summary footer block.
 * @param props.listRef - Ref to the track list for scroll-to-list.
 * @param props.listStyle - Track list container style.
 * @param props.modal - Add-to-playlist modal element.
 * @param props.onActionFocus - Reports a focused hero action for chrome scroll.
 * @param props.onContainerFocus - Scrolls the list into view when its container gains focus.
 * @param props.onHeaderLayout - Measures the header wrapper height.
 * @param props.onPressPlayAll - Starts the smart play-all target.
 * @param props.onPressPreacher - Opens the preacher page from a summary slider card.
 * @param props.onPressPreachersTitle - Opens the playlist preachers page.
 * @param props.onScrollToList - Scrolls the list past the header.
 * @param props.palette - Artwork palette.
 * @param props.renderItem - Track row renderer.
 * @param props.search - Filtered rows, header measurements and the in-flow pill.
 * @param props.statusBarStyle - Status-bar style for the palette background.
 * @param props.theme - Active theme fallback colors.
 * @param props.title - Playlist title.
 */
export const PlaylistScreenContent = ({
  artwork,
  blurhash,
  cacheStatus,
  description,
  dialog,
  imageHeight,
  imageWidth,
  isHeroControlsHidden,
  isPlayAllDisabled,
  isSummaryFooterHidden,
  listRef,
  listStyle,
  modal,
  onActionFocus,
  onContainerFocus,
  onHeaderLayout,
  onPressPlayAll,
  onPressPreacher,
  onPressPreachersTitle,
  onScrollToList,
  palette,
  renderItem,
  search,
  statusBarStyle,
  theme,
  title,
}: PlaylistScreenContentProps) => {
  const { handleInfoBlockLayout, headerBlockHeight } = useHeaderBlockHeight()

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES} backgroundColor={palette.bottomColor}>
      <View style={screenStyles.page}>
        <PlaylistBackground backgroundColor={palette.bottomColor} />
        <StatusBar style={statusBarStyle} />
        <PlaylistTrackList
          ref={listRef}
          style={listStyle}
          renderItem={renderItem}
          data={search.tracksListData}
          onScroll={search.scrollHandler}
          textColor={palette.colors.text}
          pullGesture={search.pullGesture}
          contentPull={search.contentPull}
          onPressPreacher={onPressPreacher}
          emptyMessage={search.emptyMessage}
          onContainerFocus={onContainerFocus}
          reserveHeight={search.reserveHeight}
          headerBlockHeight={headerBlockHeight}
          separatorRightInset={SLIDER_REST_INSET}
          separatorColor={palette.colors.separator}
          emptyMessageColor={palette.colors.textMuted}
          isSummaryFooterHidden={isSummaryFooterHidden}
          onPressPreachersTitle={onPressPreachersTitle}
          sermons={search.allTracksData.map(row => row.sermon)}
          headerElement={
            <>
              {search.searchItem}
              <PlaylistScreenHeader
                theme={theme}
                title={title}
                artwork={artwork}
                palette={palette}
                blurhash={blurhash}
                playlistTitle={title}
                imageWidth={imageWidth}
                imageHeight={imageHeight}
                cacheStatus={cacheStatus}
                description={description}
                onLayout={onHeaderLayout}
                onActionFocus={onActionFocus}
                onPressPlayAll={onPressPlayAll}
                onScrollToList={onScrollToList}
                contentPull={search.contentPull}
                tracksData={search.allTracksData}
                reserveHeight={search.reserveHeight}
                isPlayAllDisabled={isPlayAllDisabled}
                onInfoBlockLayout={handleInfoBlockLayout}
                isHeroControlsHidden={isHeroControlsHidden}
                headerImageHeight={search.headerImageHeight}
              />
            </>
          }
        />
        {modal}
        {dialog}
      </View>
    </InsetSyncView>
  )
}
