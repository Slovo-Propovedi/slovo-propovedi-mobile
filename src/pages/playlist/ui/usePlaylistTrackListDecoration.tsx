import { useCallback, useMemo } from 'react'
import { type ColorValue, type ListRenderItem, type ListRenderItemInfo } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { PlaylistPullBlock } from './PlaylistPullBlock'
import { PlaylistTrackSeparator } from './PlaylistTrackSeparator'

/**
 * Builds the pull-driven row wrapper and separator for the playlist track list.
 * FlatList needs stable component identities, so both are memoized on the pull
 * values instead of being allocated on every list render.
 * @param props - Pull translation, row renderer and separator palette.
 * @param props.contentPull - Downward pull translation shared with the hero.
 * @param props.renderItem - FlatList row renderer the wrapper delegates to.
 * @param props.reserveHeight - Cover top reserve shared with the hero.
 * @param props.separatorColor - Palette separator color.
 * @param props.separatorRightInset - Playlist-only right margin of the divider.
 * @returns The pulled row renderer and the pulled separator component.
 */
export const usePlaylistTrackListDecoration = <ItemT,>({
  contentPull,
  renderItem,
  reserveHeight,
  separatorColor,
  separatorRightInset,
}: {
  contentPull: SharedValue<number>
  renderItem: ListRenderItem<ItemT>
  reserveHeight: number
  separatorColor?: ColorValue
  separatorRightInset?: number
}) => {
  // Each row and its trailing hairline translate with the hero, so the list
  // never slides under it. The header (hero and pill host) stays outside these
  // wrappers: the hero translates itself and the pill keeps its own anchor.
  const renderPulledItem = useCallback(
    (info: ListRenderItemInfo<ItemT>) => (
      <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
        {renderItem(info)}
      </PlaylistPullBlock>
    ),
    [contentPull, renderItem, reserveHeight],
  )

  // FlatList needs a stable component identity: memoize the separator for the
  // palette color instead of recreating it on every render.
  const Separator = useMemo(
    () => () => (
      <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
        <PlaylistTrackSeparator color={separatorColor} rightInset={separatorRightInset} />
      </PlaylistPullBlock>
    ),
    [contentPull, reserveHeight, separatorColor, separatorRightInset],
  )

  return { renderPulledItem, Separator }
}
