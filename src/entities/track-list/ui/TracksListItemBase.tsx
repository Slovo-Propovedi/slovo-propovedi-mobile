import { ListRowItem, PressableButton } from 'shared/ui'
import { ROW_ACCESSIBILITY_ROLE } from './rowSemantics'
import { TracksListItemContent } from './TracksListItemContent'
import { TracksListItemMenuHost } from './TracksListItemMenuHost'
import { type TracksListItemProps } from './types'
import { useTracksListItemBaseState } from './useTracksListItemBaseState'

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
  renderFavoriteButton,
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
  const baseState = useTracksListItemBaseState({
    artwork,
    audioUrl,
    bindMenuOpener,
    cacheState,
    listFocus,
    menuKeyPriority,
    onPress,
    sermon,
    variant,
  })
  const {
    currentTheme,
    favoriteButton,
    handleItemPress,
    isMenuOpen,
    menuOnFocus,
    menuTabIndex,
    menuTriggerProps,
    menuTriggerRef,
    nativeMenu,
    sermonCover,
    tracksListStyles,
  } = baseState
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
          nativeMenu={nativeMenu}
          menuOnFocus={menuOnFocus}
          menuTabIndex={menuTabIndex}
          isCached={cacheState.isCached}
          isQueued={cacheState.isQueued}
          isAudioPlaying={isAudioPlaying}
          favoriteButton={favoriteButton}
          backgroundColor={backgroundColor}
          renderMenuButton={renderMenuButton}
          dotsOnPress={baseState.handleToggleMenu}
          isDownloading={cacheState.isDownloading}
          progressValue={cacheState.progressValue}
          renderFavoriteButton={renderFavoriteButton}
          blurhash={blurhash ?? sermonCover?.blurhash}
          imageWidth={imageWidth ?? sermonCover?.imageWidth}
          imageHeight={imageHeight ?? sermonCover?.imageHeight}
          isSermonCachingEnabled={cacheState.isSermonCachingEnabled}
        />
      </PressableButton>

      <TracksListItemMenuHost
        sermon={sermon}
        menu={baseState}
        cacheState={cacheState}
        menuActions={menuActions}
        renderMenuItem={renderMenuItem}
        leadingMenuActions={leadingMenuActions}
        cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
      />
    </ListRowItem>
  )
}
