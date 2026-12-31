import { type ReactElement } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'
import { type MenuItem, type MenuPrimaryAction } from 'shared/ui/menu'
import { type TrackCacheState } from './trackCacheState'

// A row-menu action that may carry the onboarding target id its dropdown row is
// wrapped with — plain data, so the entity never imports features/onboarding.
export type MenuActionItem = {
  onboardingTargetId?: string
  /** Short label promoting the action into the primary tile grid. */
  primaryLabel?: string
  /** Section grouping actions into menu sections separated by dividers. */
  section?: MenuSection
} & MenuItem

// A primary-grid tile that may carry the onboarding target id its wrapper needs.
export type MenuPrimaryActionItem = { onboardingTargetId?: string } & MenuPrimaryAction

// Logical sections of the row menu; actions of one section share a group.
export type MenuSection = 'history' | 'playlist'

// The dropdown's open/close controls handed to the owner, so a tour can drive the
// live menu without the entity knowing about onboarding.
export interface TrackListMenuControls {
  close: () => void
  open: () => void
}

export interface TracksListItemProps {
  artwork?: null | string
  audioUrl?: string
  /**
   * Palette background color for the playlist variant: the badge plate inverts
   * to `textColor` and its glyph takes this color. Defaults to the theme.
   */
  backgroundColor?: string
  /** Hands the row's dropdown open/close controls to the owner (stable callback). */
  bindMenuOpener?: (controls: TrackListMenuControls) => void
  /**
   * BlurHash обложки. Когда не передан или `null`, берётся из вложенной обложки
   * проповеди — но только если строка показывает `sermon.artwork`, а не чужое
   * изображение (обложку плейлиста в шторке плеера).
   */
  blurhash?: null | string
  /**
   * Onboarding target ids for the built-in cache action row, keyed by toggle
   * direction: `add` while the row is not cached, `remove` while it is. Plain data,
   * so the entity never imports features/onboarding.
   */
  cacheActionOnboardingTargetIds?: { add: string; remove: string }
  /** Кэш-состояние строки, посчитанное вызывающим слоем через entities/offline-cache. */
  cacheState: TrackCacheState
  /**
   * Original cover height. Когда не передан или `null`, берётся из вложенной
   * обложки проповеди — только когда строка показывает `sermon.artwork`.
   */
  imageHeight?: null | number
  /**
   * Original cover width. Когда не передан или `null`, берётся из вложенной
   * обложки проповеди — только когда строка показывает `sermon.artwork`.
   */
  imageWidth?: null | number
  isAudioPlaying?: boolean
  isPlaying: boolean
  /** Menu actions rendered above the built-in cache item (playlist favorite toggle). */
  leadingMenuActions?: MenuActionItem[]
  /**
   * Opt-in keyboard/TV focus gate: the list hands each row its roving tab stop
   * and highlight. `undefined` keeps the platform default tab order.
   */
  listFocus?: ListFocusGate
  /** Custom context-menu actions. Added after the default cache toggle. */
  menuActions?: MenuActionItem[]
  /**
   * TV: priority of this row's remote MENU claim ([`MENU_KEY_PRIORITY`]). Page
   * rows under the expanded player use `pageRow` so the player's own menu wins.
   */
  menuKeyPriority?: number
  onPress: () => void
  /** Listening progress 0..1, renders a thin bar along the row bottom edge. A value of 1 dims the row (listened). */
  progress?: number
  /**
   * Wraps the row's favorite heart (e.g. In an onboarding target); falls back
   * to the bare heart. Generic, so the entity never imports features/onboarding.
   */
  renderFavoriteButton?: (button: ReactElement) => ReactElement
  /**
   * Wraps the row's ⋯ menu trigger (e.g. In an onboarding target); falls back to the
   * bare trigger. Generic, so the entity never imports features/onboarding.
   */
  renderMenuButton?: (button: ReactElement) => ReactElement
  /** Wraps each rendered dropdown row (e.g. In an onboarding target); falls back to the bare row. */
  renderMenuItem?: (row: ReactElement, item: MenuActionItem) => ReactElement
  /** Wraps each rendered primary tile (e.g. In an onboarding target); falls back to the bare tile. */
  renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryActionItem) => ReactElement
  /** Horizontal row gutter overriding the default 12dp gutter (search aligns covers to the field magnifier). */
  rowGutter?: number
  /**
   * Sermon snapshot enabling the default variant's favorites heart.
   * `undefined` keeps the row heart-free (id-only rows).
   */
  sermon?: SermonShape
  style?: StyleProp<ViewStyle>
  subtitle?: string
  /** Palette text color for the playlist variant (title, subtitle, completed dimming). */
  textColor?: string
  title: string
  /** Row look; `playlist` is the opt-in palette-driven playlist-screen variant. */
  variant?: TracksListItemVariant
}

// The playlist screen opts into a denser, palette-driven row; every other
// consumer keeps the default rendering untouched.
export type TracksListItemVariant = 'default' | 'playlist'
