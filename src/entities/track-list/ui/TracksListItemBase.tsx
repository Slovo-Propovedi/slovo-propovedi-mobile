import { ListRowItem, ListRowShell } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { ROW_ACCESSIBILITY_ROLE } from './rowSemantics'
import { TracksListItemContent } from './TracksListItemContent'
import { TracksListItemMenuHost } from './TracksListItemMenuHost'
import { getTracksListMenuGlyphInset } from './tracksListMenuGlyphInset'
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
  renderPrimaryAction,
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
  } = baseState
  const gutter = rowGutter ?? INDENTS.middle
  return (
    <ListRowItem>
      <ListRowShell
        style={style}
        gutter={gutter}
        listFocus={listFocus}
        onPress={handleItemPress}
        accessibilityRole={ROW_ACCESSIBILITY_ROLE}
        onLongPress={menuTriggerProps.onLongPress}
        isActive={isMenuOpen && variant === 'default'}
        onContextMenu={menuTriggerProps.onContextMenu}
      >
        <TracksListItemContent
          title={title}
          artwork={artwork}
          variant={variant}
          rowGutter={gutter}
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
      </ListRowShell>

      <TracksListItemMenuHost
        sermon={sermon}
        menu={baseState}
        cacheState={cacheState}
        menuActions={menuActions}
        renderMenuItem={renderMenuItem}
        leadingMenuActions={leadingMenuActions}
        renderPrimaryAction={renderPrimaryAction}
        anchorContentInset={getTracksListMenuGlyphInset(variant)}
        cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
      />
    </ListRowItem>
  )
}
