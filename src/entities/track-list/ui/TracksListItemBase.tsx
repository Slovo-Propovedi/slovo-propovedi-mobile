import { ListRowItem, PressableButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme/ThemeContext/useTheme'
import { resolveSermonCover } from '../lib/resolveSermonCover'
import { getRowFavoriteButton } from './getRowFavoriteButton'
import { ROW_ACCESSIBILITY_ROLE } from './rowSemantics'
import { createTracksListStyles } from './styles'
import { TracksListItemContent } from './TracksListItemContent'
import { TracksListItemContextMenu } from './TracksListItemContextMenu'
import { type TracksListItemProps } from './types'
import { useTrackListItemMenu } from './useTrackListItemMenu'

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
  listFocus,
  menuActions,
  menuKeyPriority,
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
  const tracksListStyles = createTracksListStyles(currentTheme, listFocus != null)
  const {
    handleItemPress,
    handleToggleCache,
    handleToggleMenu,
    isMenuOpen,
    menuAnchor,
    menuButtonRef,
    menuTriggerProps,
    menuTriggerRef,
  } = useTrackListItemMenu({
    audioUrl,
    bindMenuOpener,
    listFocus,
    menuKeyPriority,
    onPress,
    toggleCache: cacheState.toggleCache,
  })
  // Playlist rows move the favorite toggle into their menu; only the default variant keeps it.
  const favoriteButton = getRowFavoriteButton(sermon, variant, tracksListStyles.dotsButton)
  const sermonCover = resolveSermonCover(artwork, sermon)

  return (
    <ListRowItem>
      <PressableButton
        ref={listFocus?.rowRef}
        onPress={handleItemPress}
        {...menuTriggerProps}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        {...listFocus?.native}
        accessibilityRole={ROW_ACCESSIBILITY_ROLE}
        style={[
          tracksListStyles.itemContainer,
          rowGutter === undefined ? undefined : { marginHorizontal: rowGutter },
          style,
          isMenuOpen && variant === 'default' && tracksListStyles.itemContainerActive,
          listFocus?.highlighted === true && tracksListStyles.itemContainerFocused,
        ]}
      >
        <TracksListItemContent
          title={title}
          artwork={artwork}
          variant={variant}
          progress={progress}
          subtitle={subtitle}
          ref={menuTriggerRef}
          theme={currentTheme}
          isPlaying={isPlaying}
          textColor={textColor}
          isMenuOpen={isMenuOpen}
          isCached={cacheState.isCached}
          isQueued={cacheState.isQueued}
          dotsOnPress={handleToggleMenu}
          isAudioPlaying={isAudioPlaying}
          favoriteButton={favoriteButton}
          backgroundColor={backgroundColor}
          nativeMenu={listFocus?.nativeMenu}
          renderMenuButton={renderMenuButton}
          menuOnFocus={listFocus?.menuOnFocus}
          isDownloading={cacheState.isDownloading}
          progressValue={cacheState.progressValue}
          blurhash={blurhash ?? sermonCover?.blurhash}
          imageWidth={imageWidth ?? sermonCover?.imageWidth}
          imageHeight={imageHeight ?? sermonCover?.imageHeight}
          isSermonCachingEnabled={cacheState.isSermonCachingEnabled}
          menuTabIndex={listFocus?.menuTabIndex ?? listFocus?.tabIndex}
        />
      </PressableButton>

      <TracksListItemContextMenu
        anchor={menuAnchor}
        shareSermon={sermon}
        isMenuOpen={isMenuOpen}
        menuActions={menuActions}
        onClose={handleToggleMenu}
        returnFocusRef={menuButtonRef}
        isCached={cacheState.isCached}
        renderMenuItem={renderMenuItem}
        onToggleCache={handleToggleCache}
        visualState={cacheState.visualState}
        leadingMenuActions={leadingMenuActions}
        isCacheDisabled={cacheState.isCacheDisabled}
        isSermonCachingEnabled={cacheState.isSermonCachingEnabled}
        cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
      />
    </ListRowItem>
  )
}
