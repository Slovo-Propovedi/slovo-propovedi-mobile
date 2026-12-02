import { forwardRef, type ReactElement } from 'react'
import { Text, View, type ViewInstance } from 'react-native'
import { CoverImage } from 'shared/ui/cover-image'
import { MovingText } from 'shared/ui/MovingText'
import { ProgressBar } from 'shared/ui/progress-bar/ProgressBar'
import { type ThemeColors } from 'shared/ui/theme'
import { PlayingStatusOrChacheIcon } from './PlayingStatusOrChacheIcon'
import { createPlaylistVariantStyles } from './playlistVariantStyles'
import { createTracksListStyles } from './styles'
import { TracksListMenuTrigger } from './TracksListMenuTrigger'
import { type TracksListItemVariant } from './types'

export const TracksListItemContent = forwardRef<
  ViewInstance,
  {
    artwork?: null | string
    dotsOnPress: () => void
    favoriteButton?: ReactElement
    isAudioPlaying: boolean
    isCached: boolean
    isDownloading: boolean
    isMenuOpen?: boolean
    isPlaying: boolean
    isQueued?: boolean
    isSermonCachingEnabled: boolean
    progress?: number
    progressValue: number
    /** Wraps the ⋯ trigger (e.g. In an onboarding target); falls back to the bare trigger. */
    renderMenuButton?: (button: ReactElement) => ReactElement
    subtitle?: string
    /** Palette text color for the playlist variant; defaults to the theme text. */
    textColor?: string
    theme: ThemeColors
    title: string
    variant?: TracksListItemVariant
  }
>(
  (
    {
      artwork,
      dotsOnPress,
      favoriteButton,
      isAudioPlaying,
      isCached,
      isDownloading,
      isMenuOpen = false,
      isPlaying,
      isQueued = false,
      isSermonCachingEnabled,
      progress,
      progressValue,
      renderMenuButton,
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
    const menuButton = (
      <TracksListMenuTrigger
        ref={ref}
        theme={theme}
        variant={variant}
        textColor={textColor}
        onPress={dotsOnPress}
        isMenuOpen={isMenuOpen}
      />
    )
    const titleStyle = [
      tracksListStyles.title,
      variantStyles?.title,
      isCompleted && (variantStyles?.titleCompleted ?? tracksListStyles.titleCompleted),
      isPlaying && tracksListStyles.titlePlaying,
    ]

    return (
      <>
        <View style={tracksListStyles.albumArtContainer}>
          <CoverImage
            uri={artwork}
            testID='tracks-list-item-artwork'
            style={[
              tracksListStyles.albumArt,
              variantStyles?.albumArt,
              isCompleted && tracksListStyles.albumArtCompleted,
              isPlaying && tracksListStyles.albumArtPlaying,
            ]}
          />
          {isDownloading && (
            <View style={tracksListStyles.progressBarBackground}>
              <View
                style={[tracksListStyles.progressBarFill, { width: `${progressValue * 100}%` }]}
              />
            </View>
          )}
          {!isDownloading && (!isCached || isPlaying) && (
            <PlayingStatusOrChacheIcon
              theme={theme}
              isQueued={isQueued}
              isPlaying={isPlaying}
              isAudioPlaying={isAudioPlaying}
              isSermonCachingEnabled={isSermonCachingEnabled}
            />
          )}
        </View>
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
        {favoriteButton}
        {renderMenuButton === undefined ? menuButton : renderMenuButton(menuButton)}
        {progress != null && progress > 0 && <ProgressBar progress={progress} />}
      </>
    )
  },
)
