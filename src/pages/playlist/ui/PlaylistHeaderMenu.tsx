import { useTVMenuKey } from 'shared/lib/tv'
import { ErrorModal } from 'shared/ui/error-modal'
import { buildAddAllToPlaylistHandler } from '../lib/buildAddAllToPlaylistHandler'
import { useLocalPlaylistPublish } from '../lib/useLocalPlaylistPublish'
import { usePlaylistCacheError } from '../lib/usePlaylistCacheError'
import { usePlaylistHistoryMenu } from '../lib/usePlaylistHistoryMenu'
import { usePlaylistManagementMenu } from '../lib/usePlaylistManagementMenu'
import { usePlaylistMenuTourActions } from '../lib/usePlaylistMenuTourActions'
import { usePlaylistOfflineMenu } from '../lib/usePlaylistOfflineMenu'
import { PlaylistHeaderActions } from './PlaylistHeaderActions'
import { PlaylistHeaderDialogs } from './PlaylistHeaderDialogs'
import { type PlaylistHeaderMenuProps } from './PlaylistHeaderMenu.types'
import { PlaylistHeaderMenuDropdown } from './PlaylistHeaderMenuDropdown'

// Page-level fallback sits below focused sermon rows (their default priority is 0).
const MENU_KEY_FALLBACK_PRIORITY = -1

export const PlaylistHeaderMenu = ({
  accessibilityLabel = 'Меню плейлиста',
  beforeMenu,
  cacheStatus,
  iconColor,
  isEditEnabled = false,
  menuDpadFocus,
  menuKeyFallback = false,
  onAddAllToPlaylist,
  onboardingTargetId,
  playlist,
  playlistTitle,
  tracksData,
}: PlaylistHeaderMenuProps) => {
  const offlineMenu = usePlaylistOfflineMenu(tracksData, playlistTitle, cacheStatus)
  const {
    allCached,
    buttonRef,
    handleAddAllToOfflineOption,
    handleClearCacheOption,
    handleOpenMenu,
    handleStopCaching,
    isAddAllToOfflineDisabled,
    isCaching,
    isClearCacheDisabled,
    isOfflineItemsVisible,
    menuAnchor,
    menuButtonRef,
    menuVisible,
    setMenuVisible,
  } = offlineMenu
  useTVMenuKey(menuKeyFallback, handleOpenMenu, { priority: MENU_KEY_FALLBACK_PRIORITY })

  const closeMenu = usePlaylistMenuTourActions(handleOpenMenu, setMenuVisible)

  const addAllHandler = buildAddAllToPlaylistHandler(onAddAllToPlaylist, playlist, closeMenu)
  const historyMenu = usePlaylistHistoryMenu(playlist, closeMenu)
  const { error, handleErrorClose } = usePlaylistCacheError(offlineMenu.cacheDialogVisible)
  const { canPublish, handlePublish, isLocalPlaylist } = useLocalPlaylistPublish(
    playlist,
    closeMenu,
  )
  const { canClear, canDelete, renderDialogs, requestClear, requestDelete } =
    usePlaylistManagementMenu(isEditEnabled && isLocalPlaylist, closeMenu)

  return (
    <>
      <PlaylistHeaderActions
        buttonRef={buttonRef}
        iconColor={iconColor}
        beforeMenu={beforeMenu}
        playlistId={playlist.id}
        onOpenMenu={handleOpenMenu}
        menuButtonRef={menuButtonRef}
        menuDpadFocus={menuDpadFocus}
        accessibilityLabel={accessibilityLabel}
        onboardingTargetId={onboardingTargetId}
        isEditable={isEditEnabled && isLocalPlaylist}
      />

      <PlaylistHeaderMenuDropdown
        anchor={menuAnchor}
        onClose={closeMenu}
        canClear={canClear}
        anchorRef={buttonRef}
        visible={menuVisible}
        canDelete={canDelete}
        allCached={allCached}
        isCaching={isCaching}
        canPublish={canPublish}
        onPublish={handlePublish}
        returnFocusRef={menuButtonRef}
        onStopCaching={handleStopCaching}
        onAddAllToPlaylist={addAllHandler}
        canMarkAll={historyMenu.canMarkAll}
        onClearCache={handleClearCacheOption}
        onClear={() => requestClear(playlist.id)}
        onDelete={() => requestDelete(playlist.id)}
        onMarkAll={historyMenu.handleMarkAllOption}
        isClearCacheDisabled={isClearCacheDisabled}
        isOfflineItemsVisible={isOfflineItemsVisible}
        onAddAllToOffline={handleAddAllToOfflineOption}
        onRemoveFromHistory={historyMenu.handleRemoveOption}
        isAddAllToOfflineDisabled={isAddAllToOfflineDisabled}
        canRemoveFromHistory={historyMenu.canRemoveFromHistory}
      />

      <PlaylistHeaderDialogs
        tracksData={tracksData}
        offlineMenu={offlineMenu}
        historyMenu={historyMenu}
      />

      <ErrorModal error={error} visible={error !== null} onClose={handleErrorClose} />

      {renderDialogs()}
    </>
  )
}
