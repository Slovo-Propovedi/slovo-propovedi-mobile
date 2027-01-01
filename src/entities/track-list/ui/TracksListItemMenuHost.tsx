import { type TrackCacheState } from './trackCacheState'
import { TracksListItemContextMenu } from './TracksListItemContextMenu'
import { type MenuActionItem, type TracksListItemProps } from './types'
import { type TrackListItemMenu } from './useTrackListItemMenu.types'

/**
 * Context-menu host of one track row: binds the row's menu state and cache
 * snapshot to the shared dropdown.
 * @param props - Menu state, cache snapshot and row-level wrappers/actions.
 * @param props.anchorContentInset - Trigger glyph right inset in px.
 * @param props.cacheActionOnboardingTargetIds - Onboarding targets of the cache action.
 * @param props.cacheState - Cache status snapshot of the row.
 * @param props.leadingMenuActions - Actions rendered above the cache item.
 * @param props.menu - Live dropdown state and handlers of the row.
 * @param props.menuActions - Custom context-menu actions.
 * @param props.renderMenuItem - Wraps each rendered dropdown row.
 * @param props.renderPrimaryAction - Wraps each rendered primary tile.
 * @param props.sermon - Sermon snapshot enabling the share action.
 */
export const TracksListItemMenuHost = ({
  anchorContentInset,
  cacheActionOnboardingTargetIds,
  cacheState,
  leadingMenuActions,
  menu,
  menuActions,
  renderMenuItem,
  renderPrimaryAction,
  sermon,
}: {
  /** Distance from the row trigger button's right edge to its dots glyph edge. */
  anchorContentInset: number
  cacheActionOnboardingTargetIds?: TracksListItemProps['cacheActionOnboardingTargetIds']
  cacheState: TrackCacheState
  leadingMenuActions?: MenuActionItem[]
  menu: TrackListItemMenu
  menuActions?: MenuActionItem[]
  renderMenuItem?: TracksListItemProps['renderMenuItem']
  renderPrimaryAction?: TracksListItemProps['renderPrimaryAction']
  sermon?: TracksListItemProps['sermon']
}) => (
  <TracksListItemContextMenu
    shareSermon={sermon}
    anchor={menu.menuAnchor}
    menuActions={menuActions}
    isMenuOpen={menu.isMenuOpen}
    isCached={cacheState.isCached}
    onClose={menu.handleToggleMenu}
    renderMenuItem={renderMenuItem}
    returnFocusRef={menu.menuButtonRef}
    visualState={cacheState.visualState}
    onToggleCache={menu.handleToggleCache}
    anchorContentInset={anchorContentInset}
    leadingMenuActions={leadingMenuActions}
    renderPrimaryAction={renderPrimaryAction}
    isCacheDisabled={cacheState.isCacheDisabled}
    isSermonCachingEnabled={cacheState.isSermonCachingEnabled}
    cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
  />
)
