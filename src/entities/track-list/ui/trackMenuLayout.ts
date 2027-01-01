import { hyphenateMenuTileLabel } from 'shared/ui/menu'
import { type CacheActionItem } from './trackMenuCacheAction'
import { type MenuActionItem, type MenuPrimaryActionItem, type MenuSection } from './types'

const SHARE_ICON = 'share-outline' as const
const SHARE_TILE_LABEL = hyphenateMenuTileLabel('Поделиться')
const SHARE_ROW_TEXT = 'Поделиться проповедью'
// iOS-style primary grid shows at most three tiles; overflow falls back to rows.
const MAX_PRIMARY_ACTIONS = 3

const toPrimaryAction = (action: MenuActionItem): MenuPrimaryActionItem | undefined => {
  if (action.primaryLabel === undefined || action.icon === undefined) return undefined
  const base = {
    disabled: action.disabled,
    label: hyphenateMenuTileLabel(action.primaryLabel),
    onboardingTargetId: action.onboardingTargetId,
    onPress: action.onPress,
  }
  return action.iconFamily === 'material-community'
    ? { ...base, icon: action.icon, iconFamily: 'material-community' }
    : { ...base, icon: action.icon }
}

// One group per section, keeping the first-seen section order.
const groupMenuActions = (actions: MenuActionItem[]): MenuActionItem[][] => {
  const groups = new Map<MenuSection | undefined, MenuActionItem[]>()
  actions.forEach(action => {
    const group = groups.get(action.section)
    if (group) group.push(action)
    else groups.set(action.section, [action])
  })
  return [...groups.values()]
}

/**
 * Lays out the track-row context menu: primary tiles first, then sectioned rows.
 * Primary-labeled actions of the row lead the grid (add-to-playlist, favorite)
 * so the tiles read Добавить · Избранное · Поделиться; the offline cache action
 * is always a row.
 * @param input - Menu sources (actions, cache action, share) and their handlers.
 * @param input.cacheAction - Resolved cache action copy.
 * @param input.cacheActionOnboardingTargetId - Onboarding target of the cache action.
 * @param input.isCacheDisabled - Disables the cache action.
 * @param input.isSermonCachingEnabled - When off, the cache action is omitted.
 * @param input.leadingMenuActions - Actions leading the menu (playlist favorite).
 * @param input.menuActions - Sectioned actions below the leading ones.
 * @param input.onShare - Opens the share modal.
 * @param input.onToggleCache - Toggles the row's offline cache.
 * @param input.shareSermon - Sermon snapshot enabling the share action.
 * @returns Primary tile actions and grouped rows.
 */
export const buildTrackMenuLayout = ({
  cacheAction,
  cacheActionOnboardingTargetId,
  isCacheDisabled,
  isSermonCachingEnabled,
  leadingMenuActions,
  menuActions,
  onShare,
  onToggleCache,
  shareSermon,
}: {
  cacheAction: CacheActionItem
  cacheActionOnboardingTargetId: string | undefined
  isCacheDisabled: boolean
  isSermonCachingEnabled: boolean
  leadingMenuActions: MenuActionItem[] | undefined
  menuActions: MenuActionItem[] | undefined
  onShare: () => void
  onToggleCache: () => void
  shareSermon: { id: string; title: string } | undefined
}): { groups: MenuActionItem[][]; primaryActions: MenuPrimaryActionItem[] } => {
  const primaryActions: MenuPrimaryActionItem[] = []
  const addPrimary = (action: MenuPrimaryActionItem): boolean => {
    if (primaryActions.length >= MAX_PRIMARY_ACTIONS) return false
    primaryActions.push(action)
    return true
  }

  // Section actions lead the grid (add-to-playlist); an overflow action keeps
  // its row in its section below.
  const promotedMenuActions = new Set<MenuActionItem>()
  ;(menuActions ?? []).forEach(action => {
    const primary = toPrimaryAction(action)
    if (primary !== undefined && addPrimary(primary)) promotedMenuActions.add(action)
  })

  const leadingRows: MenuActionItem[] = []
  ;(leadingMenuActions ?? []).forEach(action => {
    const primary = toPrimaryAction(action)
    if (primary === undefined || !addPrimary(primary)) leadingRows.push(action)
  })

  const shareRows: MenuActionItem[] = []
  if (shareSermon !== undefined) {
    const sharePrimary: MenuPrimaryActionItem = {
      icon: SHARE_ICON,
      label: SHARE_TILE_LABEL,
      onPress: onShare,
    }
    if (!addPrimary(sharePrimary))
      shareRows.push({ icon: SHARE_ICON, onPress: onShare, text: SHARE_ROW_TEXT })
  }

  const cacheRows: MenuActionItem[] = []
  if (isSermonCachingEnabled)
    cacheRows.push({
      disabled: isCacheDisabled,
      icon: cacheAction.icon,
      onboardingTargetId: cacheActionOnboardingTargetId,
      onPress: onToggleCache,
      text: cacheAction.text,
    })

  const rowMenuActions = (menuActions ?? []).filter(action => !promotedMenuActions.has(action))
  const groups = [leadingRows, ...groupMenuActions(rowMenuActions), shareRows, cacheRows].filter(
    group => group.length > 0,
  )
  return { groups, primaryActions }
}
