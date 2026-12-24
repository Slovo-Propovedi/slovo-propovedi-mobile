import { type ReactElement } from 'react'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type ThemeColors } from 'shared/ui/theme'
import { type TracksListItemVariant } from './types'

export interface TracksListItemContentProps {
  artwork?: null | string
  /** Palette background for the playlist variant's inverted badge. */
  backgroundColor?: string
  /** BlurHash placeholder shown while the row artwork loads. */
  blurhash?: null | string
  dotsOnPress: () => void
  favoriteButton?: ReactElement
  /** Original cover image height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover image width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  isAudioPlaying: boolean
  isCached: boolean
  isDownloading: boolean
  isMenuOpen?: boolean
  isPlaying: boolean
  isQueued?: boolean
  isSermonCachingEnabled: boolean
  /** Web: the ⋯ trigger gained focus, so the list can re-anchor the rove on it. */
  menuOnFocus?: () => void
  /** Roving tab stop of the ⋯ trigger inside a gated list; `undefined` keeps the default. */
  menuTabIndex?: -1 | 0
  /** Native TV: focus state of the ⋯ trigger (its own D-pad stop). */
  nativeMenu?: ListFocusGate['nativeMenu']
  progress?: number
  progressValue: number
  /** Wraps the favorite heart (e.g. In an onboarding target); falls back to the bare heart. */
  renderFavoriteButton?: (button: ReactElement) => ReactElement
  /** Wraps the ⋯ trigger (e.g. In an onboarding target); falls back to the bare trigger. */
  renderMenuButton?: (button: ReactElement) => ReactElement
  /** Horizontal gutter of the full-bleed row; positions the progress bar inset. */
  rowGutter?: number
  subtitle?: string
  /** Palette text color for the playlist variant; defaults to the theme text. */
  textColor?: string
  theme: ThemeColors
  title: string
  variant?: TracksListItemVariant
}
