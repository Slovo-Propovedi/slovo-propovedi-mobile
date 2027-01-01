import { type ReactElement } from 'react'
import { OnboardingTarget } from 'features/onboarding'
import { type MenuActionItem } from 'entities/track-list'
import { MenuDropdown } from 'shared/ui/menu'
import { buildPlaylistHeaderMenuGroups } from '../lib/buildPlaylistHeaderMenuGroups'
import { type PlaylistHeaderMenuDropdownProps } from './PlaylistHeaderMenuDropdown.types'
import { PLAYLIST_HEADER_MENU_GLYPH_INSET } from './playlistHeaderMenuGlyphInset'

// Only menu rows carrying an onboarding target id are wrapped; the rest render
// bare, so the tour spotlights just the targeted items.
const renderMenuRow = (row: ReactElement, item: MenuActionItem) =>
  item.onboardingTargetId === undefined ? (
    row
  ) : (
    <OnboardingTarget id={item.onboardingTargetId}>{row}</OnboardingTarget>
  )

export const PlaylistHeaderMenuDropdown = ({
  anchor,
  anchorRef,
  onClose,
  returnFocusRef,
  visible,
  ...input
}: PlaylistHeaderMenuDropdownProps) => (
  <MenuDropdown
    anchor={anchor}
    onClose={onClose}
    visible={visible}
    anchorRef={anchorRef}
    renderItem={renderMenuRow}
    returnFocusRef={returnFocusRef}
    groups={buildPlaylistHeaderMenuGroups(input)}
    anchorContentInset={PLAYLIST_HEADER_MENU_GLYPH_INSET}
  />
)
