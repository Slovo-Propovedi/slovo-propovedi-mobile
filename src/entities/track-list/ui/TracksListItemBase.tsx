import { Platform } from 'react-native'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme/ThemeContext/useTheme'
import { FavoriteSermonButton } from './FavoriteSermonButton'
import { createTracksListStyles } from './styles'
import { TracksListItemContent } from './TracksListItemContent'
import { TracksListItemContextMenu } from './TracksListItemContextMenu'
import { type TracksListItemProps } from './types'
import { useTrackListItemMenu } from './useTrackListItemMenu'

// Web: the row renders as <div role="link" tabindex=0> so Vimium hints work and
// Enter activates while Space scrolls — link semantics. Native keeps the button role.
const ROW_ACCESSIBILITY_ROLE = Platform.OS === 'web' ? 'link' : 'button'

export const TracksListItemBase = ({
  artwork,
  audioUrl,
  backgroundColor,
  bindMenuOpener,
  blurhash,
  cacheActionOnboardingTargetIds,
  cacheState,
  imageHeight,
  imageWidth,
  isAudioPlaying = false,
  isPlaying,
  leadingMenuActions,
  menuActions,
  onPress,
  progress,
  renderMenuButton,
  renderMenuItem,
  rowGutter,
  sermon,
  style,
  subtitle,
  textColor,
  title,
  variant = 'default',
}: TracksListItemProps) => {
  const { currentTheme } = useTheme()
  const tracksListStyles = createTracksListStyles(currentTheme)
  const {
    isCached,
    isCacheDisabled,
    isDownloading,
    isQueued,
    isSermonCachingEnabled,
    progressValue,
    toggleCache,
    visualState,
  } = cacheState
  const {
    dotsButtonRef,
    handleItemPress,
    handleToggleCache,
    handleToggleMenu,
    isMenuOpen,
    menuAnchor,
  } = useTrackListItemMenu({ audioUrl, bindMenuOpener, onPress, toggleCache })

  // The playlist row moves the favorite toggle into its menu, so the heart stays
  // only in the default variant.
  const favoriteButton =
    sermon === undefined || variant === 'playlist' ? undefined : (
      <FavoriteSermonButton sermon={sermon} style={tracksListStyles.dotsButton} />
    )
  // The sermon cover fallback belongs only to a row that shows the sermon's own
  // artwork: a row showing another image (the playlist cover in the player
  // sheet) must not borrow the sermon's BlurHash or dimensions.
  const showsSermonArtwork = Boolean(artwork) && artwork === sermon?.artwork
  const sermonCover = showsSermonArtwork ? sermon?.cover : undefined

  return (
    <>
      <PressableButton
        onPress={handleItemPress}
        onLongPress={handleToggleMenu}
        accessibilityRole={ROW_ACCESSIBILITY_ROLE}
        style={[
          style,
          tracksListStyles.itemContainer,
          rowGutter === undefined ? undefined : { marginHorizontal: rowGutter },
          isMenuOpen && variant === 'default' && tracksListStyles.itemContainerActive,
        ]}
      >
        <TracksListItemContent
          title={title}
          artwork={artwork}
          variant={variant}
          isCached={isCached}
          progress={progress}
          ref={dotsButtonRef}
          subtitle={subtitle}
          isQueued={isQueued}
          theme={currentTheme}
          isPlaying={isPlaying}
          textColor={textColor}
          isMenuOpen={isMenuOpen}
          isDownloading={isDownloading}
          progressValue={progressValue}
          dotsOnPress={handleToggleMenu}
          isAudioPlaying={isAudioPlaying}
          favoriteButton={favoriteButton}
          backgroundColor={backgroundColor}
          renderMenuButton={renderMenuButton}
          blurhash={blurhash ?? sermonCover?.blurhash}
          isSermonCachingEnabled={isSermonCachingEnabled}
          imageWidth={imageWidth ?? sermonCover?.imageWidth}
          imageHeight={imageHeight ?? sermonCover?.imageHeight}
        />
      </PressableButton>

      <TracksListItemContextMenu
        isCached={isCached}
        anchor={menuAnchor}
        isMenuOpen={isMenuOpen}
        menuActions={menuActions}
        visualState={visualState}
        onClose={handleToggleMenu}
        renderMenuItem={renderMenuItem}
        isCacheDisabled={isCacheDisabled}
        onToggleCache={handleToggleCache}
        leadingMenuActions={leadingMenuActions}
        isSermonCachingEnabled={isSermonCachingEnabled}
        cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
      />
    </>
  )
}
