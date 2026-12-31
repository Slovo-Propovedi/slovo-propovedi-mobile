import { type ReactElement, type RefObject, useState } from 'react'
import { type ViewInstance } from 'react-native'
import { SermonShareModal } from 'shared/ui'
import { type AnchorRect, MenuDropdown } from 'shared/ui/menu'
import { type TrackCacheVisualState } from './trackCacheState'
import { getCacheActionItem } from './trackMenuCacheAction'
import { buildTrackMenuLayout } from './trackMenuLayout'
import { type MenuActionItem, type MenuPrimaryActionItem } from './types'

interface TracksListItemContextMenuProps {
  anchor: AnchorRect | null
  /**
   * Onboarding target ids for the cache action, keyed by toggle direction: the
   * `add` id wraps it while the row is not cached, `remove` while it is.
   */
  cacheActionOnboardingTargetIds?: { add: string; remove: string }
  isCached: boolean
  isCacheDisabled?: boolean
  isMenuOpen: boolean
  /** Global sermon-caching setting; when off, the cache action is omitted. */
  isSermonCachingEnabled: boolean
  /** Actions rendered above the cache item (leading menu affordances). */
  leadingMenuActions?: MenuActionItem[]
  menuActions?: MenuActionItem[]
  onClose: () => void
  onToggleCache: () => void
  /** Wraps each rendered dropdown row (e.g. In an onboarding target). */
  renderMenuItem?: (row: ReactElement, item: MenuActionItem) => ReactElement
  /** Wraps each rendered primary tile (e.g. In an onboarding target). */
  renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryActionItem) => ReactElement
  /** TV: the ⋯ trigger that opened the menu, to refocus it after close. */
  returnFocusRef?: RefObject<null | ViewInstance>
  /** Sermon snapshot enabling the share tile; absent on rows without a sermon. */
  shareSermon?: { id: string; title: string }
  visualState: TrackCacheVisualState
}

export const TracksListItemContextMenu = ({
  anchor,
  cacheActionOnboardingTargetIds,
  isCached,
  isCacheDisabled = false,
  isMenuOpen,
  isSermonCachingEnabled,
  leadingMenuActions,
  menuActions,
  onClose,
  onToggleCache,
  renderMenuItem,
  renderPrimaryAction,
  returnFocusRef,
  shareSermon,
  visualState,
}: TracksListItemContextMenuProps) => {
  const [isShareVisible, setShareVisible] = useState(false)
  const cacheAction = getCacheActionItem(visualState, isCached)
  const cacheActionOnboardingTargetId =
    cacheActionOnboardingTargetIds === undefined
      ? undefined
      : isCached
        ? cacheActionOnboardingTargetIds.remove
        : cacheActionOnboardingTargetIds.add
  const { groups, primaryActions } = buildTrackMenuLayout({
    cacheAction,
    cacheActionOnboardingTargetId,
    isCacheDisabled,
    isSermonCachingEnabled,
    leadingMenuActions,
    menuActions,
    onShare: () => setShareVisible(true),
    onToggleCache,
    shareSermon,
  })

  return (
    <>
      <MenuDropdown
        anchor={anchor}
        groups={groups}
        onClose={onClose}
        visible={isMenuOpen}
        renderItem={renderMenuItem}
        primaryActions={primaryActions}
        returnFocusRef={returnFocusRef}
        renderPrimaryAction={renderPrimaryAction}
      />
      {shareSermon && (
        <SermonShareModal
          sermon={shareSermon}
          isVisible={isShareVisible}
          onClose={() => setShareVisible(false)}
        />
      )}
    </>
  )
}
