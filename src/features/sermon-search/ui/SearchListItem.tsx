import { type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { ListRowItem, PressableButton } from 'shared/ui'
import { CoverImage } from 'shared/ui/cover-image'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { styles } from './SearchListItem.styles'

const FOCUSED_ROW_ALPHA = 0.12

/**
 * Playlist/preacher search row. Geometry (padding, margins, 50px artwork, title
 * and subtitle typography, min height) mirrors TracksListItem exactly so all
 * three search groups share the same row height — without pulling in the track
 * row's cache badge and dots menu, which do not apply to playlists/preachers.
 * @param root0 - Row props.
 * @param root0.artwork - Cover URI; omitted rows (preachers) keep the track row height via a min-height text column.
 * @param root0.artworkNode - Custom artwork node (e.g. A letter tile) rendered in the artwork slot.
 * @param root0.blurhash - BlurHash placeholder shown while the artwork loads.
 * @param root0.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param root0.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param root0.listFocus - Opt-in keyboard/D-pad focus gate of the row.
 * @param root0.onPress - Row press handler.
 * @param root0.rowGutter - Optional horizontal gutter overriding the default 12dp margin.
 * @param root0.subtitle - Optional playlist-style secondary line.
 * @param root0.title - Primary row label.
 */
export const SearchListItem = ({
  artwork,
  artworkNode,
  blurhash,
  imageHeight,
  imageWidth,
  listFocus,
  onPress,
  rowGutter,
  subtitle,
  title,
}: {
  artwork?: null | string
  artworkNode?: ReactNode
  /** BlurHash placeholder shown while the row artwork loads. */
  blurhash?: null | string
  /** Original cover height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  /** Opt-in keyboard/D-pad focus gate: roving stop and highlight. */
  listFocus?: ListFocusGate
  onPress: () => void
  rowGutter?: number
  subtitle?: string
  title: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <ListRowItem>
      <PressableButton
        onPress={onPress}
        ref={listFocus?.rowRef}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        {...listFocus?.native}
        style={[
          styles.row,
          rowGutter === undefined ? undefined : { marginHorizontal: rowGutter },
          listFocus?.highlighted === true && {
            backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
          },
        ]}
      >
        {artworkNode ? (
          <View style={styles.artworkSpacer}>{artworkNode}</View>
        ) : artwork == null ? null : (
          <CoverImage
            uri={artwork}
            blurhash={blurhash}
            style={styles.artwork}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
          />
        )}
        <View style={styles.texts}>
          <Text numberOfLines={1} style={[styles.title, { color: currentTheme.text }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={[styles.subtitle, { color: currentTheme.textMuted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </PressableButton>
    </ListRowItem>
  )
}
