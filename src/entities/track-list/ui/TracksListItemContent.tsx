import { forwardRef } from 'react'
import { StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { MovingText } from 'shared/ui/MovingText'
import { ProgressBar } from 'shared/ui/progress-bar/ProgressBar'
import { INDENTS } from 'shared/ui/theme'
import { createPlaylistVariantStyles } from './playlistVariantStyles'
import { createTracksListStyles } from './styles'
import { TracksListAlbumArt } from './TracksListAlbumArt'
import { type TracksListItemContentProps } from './TracksListItemContent.types'
import { TracksListMenuTrigger } from './TracksListMenuTrigger'

export const TracksListItemContent = forwardRef<ViewInstance, TracksListItemContentProps>(
  (
    {
      artwork,
      backgroundColor,
      blurhash,
      dotsOnPress,
      favoriteButton,
      imageHeight,
      imageWidth,
      isAudioPlaying,
      isCached,
      isDownloading,
      isMenuOpen = false,
      isPlaying,
      isQueued = false,
      isSermonCachingEnabled,
      menuOnFocus,
      menuTabIndex,
      nativeMenu,
      progress,
      progressValue,
      renderFavoriteButton,
      renderMenuButton,
      rowGutter,
      subtitle,
      textColor,
      theme,
      title,
      variant = 'default',
    },
    ref,
  ) => {
    const tracksListStyles = createTracksListStyles(theme)
    const isPlaylist = variant === 'playlist'
    const variantStyles = isPlaylist ? createPlaylistVariantStyles(textColor ?? theme.text) : null
    const isCompleted = progress != null && progress >= 1
    const gutter = rowGutter ?? INDENTS.middle
    const menuButton = (
      <TracksListMenuTrigger
        ref={ref}
        theme={theme}
        variant={variant}
        textColor={textColor}
        onPress={dotsOnPress}
        isMenuOpen={isMenuOpen}
        tabIndex={menuTabIndex}
        {...nativeMenu}
        onFocus={menuOnFocus ?? nativeMenu?.onFocus}
        stopFocusPropagation={nativeMenu !== undefined}
      />
    )
    const titleStyle = [
      tracksListStyles.title,
      variantStyles?.title,
      isCompleted && (variantStyles?.titleCompleted ?? tracksListStyles.titleCompleted),
      isPlaying && (variantStyles?.titlePlaying ?? tracksListStyles.titlePlaying),
    ]

    return (
      <>
        <TracksListAlbumArt
          theme={theme}
          artwork={artwork}
          variant={variant}
          blurhash={blurhash}
          isCached={isCached}
          isQueued={isQueued}
          isPlaying={isPlaying}
          textColor={textColor}
          imageWidth={imageWidth}
          imageHeight={imageHeight}
          isCompleted={isCompleted}
          isDownloading={isDownloading}
          progressValue={progressValue}
          isAudioPlaying={isAudioPlaying}
          backgroundColor={backgroundColor}
          isSermonCachingEnabled={isSermonCachingEnabled}
        />
        <View style={tracksListStyles.textContainer}>
          {isPlaylist ? (
            <Text numberOfLines={1} style={titleStyle} ellipsizeMode='tail'>
              {title}
            </Text>
          ) : (
            <MovingText text={title} style={titleStyle} />
          )}
          {subtitle ? (
            <Text style={[tracksListStyles.subtitle, variantStyles?.subtitle]}>{subtitle}</Text>
          ) : null}
        </View>
        {favoriteButton === undefined
          ? null
          : renderFavoriteButton === undefined
            ? favoriteButton
            : renderFavoriteButton(favoriteButton)}
        {renderMenuButton === undefined ? menuButton : renderMenuButton(menuButton)}
        {progress != null && progress > 0 && (
          <View pointerEvents='none' style={[styles.progressHost, { left: gutter, right: gutter }]}>
            <ProgressBar progress={progress} color={isPlaylist ? textColor : undefined} />
          </View>
        )}
      </>
    )
  },
)

const styles = StyleSheet.create({
  progressHost: {
    bottom: 0,
    position: 'absolute',
    top: 0,
  },
})
