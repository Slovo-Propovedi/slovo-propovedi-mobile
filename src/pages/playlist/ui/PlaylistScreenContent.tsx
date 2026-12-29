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
 */
export const PlaylistScreenContent = (props: PlaylistScreenContentProps) => {
  const {
    artwork,
    blurhash,
    cacheStatus,
    description,
    dialog,
    imageHeight,
    imageWidth,
    isHeroControlsHidden,
    isLoadingMore,
    isPlayAllDisabled,
    isSummaryFooterHidden,
    listRef,
    listStyle,
    modal,
    onActionFocus,
    onContainerFocus,
    onEndReached,
    onHeaderLayout,
    onPressPlayAll,
    onPressPreacher,
    onPressPreachersTitle,
    onScrollToList,
    palette,
    renderItem,
    search,
    statusBarStyle,
    summary,
    theme,
    title,
  } = props
  const { handleInfoBlockLayout, headerBlockHeight } = useHeaderBlockHeight()

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES} backgroundColor={palette.bottomColor}>
      <View style={screenStyles.page}>
        <PlaylistBackground backgroundColor={palette.bottomColor} />
        <StatusBar style={statusBarStyle} />
        <PlaylistTrackList
          ref={listRef}
          style={listStyle}
          summary={summary}
          renderItem={renderItem}
          onEndReached={onEndReached}
          data={search.tracksListData}
          isLoadingMore={isLoadingMore}
          onScroll={search.scrollHandler}
          textColor={palette.colors.text}
          pullGesture={search.pullGesture}
          contentPull={search.contentPull}
          onPressPreacher={onPressPreacher}
          emptyMessage={search.emptyMessage}
          dominantColor={palette.bottomColor}
          onContainerFocus={onContainerFocus}
          reserveHeight={search.reserveHeight}
          headerBlockHeight={headerBlockHeight}
          separatorRightInset={SLIDER_REST_INSET}
          separatorColor={palette.colors.separator}
          emptyMessageColor={palette.colors.textMuted}
          isSummaryFooterHidden={isSummaryFooterHidden}
          onPressPreachersTitle={onPressPreachersTitle}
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
