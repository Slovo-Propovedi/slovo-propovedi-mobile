import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type AnchorRect } from 'shared/ui/menu'

export interface PlayerMenuProps {
  /** Trigger rect in window coordinates; pivots the sheet entrance from it. */
  anchor?: AnchorRect | null
  /**
   * Distance in px from the trigger button's right edge to its glyph's right
   * edge; aligns the sheet grid right edge with that glyph edge (default 0).
   */
  anchorContentInset?: number
  canRemoveFromPlaylist: boolean
  isCached?: boolean
  /** Whether the current sermon already sits in «Избранное» (filled tile icon). */
  isFavorite?: boolean
  /** Opens the add-to-playlist picker for the current sermon (first grid tile). */
  onAddToPlaylist?: () => void
  onClose: () => void
  onOpenSoundSettings: () => void
  onRequestRemoveFromPlaylist?: () => void
  onShare: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  onToggleFavorite?: () => void
  /** `sheet` — fullscreen popover with its own backdrop; `anchored` — content for an `AnchoredDropdown` portal. */
  variant?: 'anchored' | 'sheet'
  /** Sheet only: drives the shared menu presence (open phase and exit animation). */
  visible?: boolean
  visualState: TrackCacheVisualState
}
