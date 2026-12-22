import { useTheme } from 'shared/ui/theme/ThemeContext/useTheme'
import { resolveSermonCover } from '../lib/resolveSermonCover'
import { getRowFavoriteButton } from './getRowFavoriteButton'
import { createTracksListStyles } from './styles'
import { type TracksListItemProps } from './types'
import { useTrackListItemMenu } from './useTrackListItemMenu'

type TracksListItemBaseStateInput = Pick<
  TracksListItemProps,
  | 'artwork'
  | 'audioUrl'
  | 'bindMenuOpener'
  | 'cacheState'
  | 'listFocus'
  | 'menuKeyPriority'
  | 'onPress'
  | 'sermon'
  | 'variant'
>

/**
 * Derived state of one track row: theme styles, menu-control bindings, the
 * favorite heart element and the resolved cover fallback.
 * @param props - Row inputs the derived state depends on.
 * @param props.artwork - Row artwork override.
 * @param props.audioUrl - Current sermon audio URL.
 * @param props.bindMenuOpener - Tour menu-opener binding callback.
 * @param props.cacheState - Row cache status snapshot.
 * @param props.listFocus - Opt-in roving/D-pad focus gate.
 * @param props.menuKeyPriority - TV MENU-key claim priority.
 * @param props.onPress - Row activation handler.
 * @param props.sermon - Sermon snapshot of the row.
 * @param props.variant - Row visual variant.
 * @returns Row styles, menu bindings, favorite element and cover metadata.
 */
export const useTracksListItemBaseState = ({
  artwork,
  audioUrl,
  bindMenuOpener,
  cacheState,
  listFocus,
  menuKeyPriority,
  onPress,
  sermon,
  variant = 'default',
}: TracksListItemBaseStateInput) => {
  const { currentTheme } = useTheme()
  const tracksListStyles = createTracksListStyles(currentTheme, listFocus != null)
  // Playlist rows move the favorite toggle into their menu; only the default variant keeps it.
  const favoriteButton = getRowFavoriteButton(
    sermon,
    variant,
    tracksListStyles.dotsButton,
    listFocus,
  )
  // With a heart the member stops are heart first, menu second.
  const menuStop = favoriteButton === undefined ? undefined : listFocus?.memberStops?.[1]
  const menu = useTrackListItemMenu({
    audioUrl,
    bindMenuOpener,
    listFocus,
    menuKeyPriority,
    menuStop,
    onPress,
    toggleCache: cacheState.toggleCache,
  })
  const sermonCover = resolveSermonCover(artwork, sermon)

  return {
    ...menu,
    currentTheme,
    favoriteButton,
    menuOnFocus: menuStop?.onFocus ?? listFocus?.menuOnFocus,
    menuTabIndex: menuStop?.tabIndex ?? listFocus?.menuTabIndex ?? listFocus?.tabIndex,
    nativeMenu: menuStop?.native ?? listFocus?.nativeMenu,
    sermonCover,
    tracksListStyles,
  }
}
