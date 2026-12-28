import { memo } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import {
  useFocusTarget,
  useFocusTargetRegistration,
  useSheetChromeDownFocus,
} from 'shared/lib/list-navigation'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { ArtworkSquare } from './ArtworkSquare'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Compact header of the inline queue: the artwork square, title/subtitle and
 * favorite cluster slots are reserved here while their persistent instances
 * own the pixels and fly into these slots during the queue morph. In list mode
 * it is plain scroll content, so the row keeps its layout block and rides the
 * native list scroll; the persistent layers mirror the scroll offset.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the favorites.
 * @param root0.artworkEnterStyle - Morph enter fade of the cover (opacity only).
 * @param root0.backgroundColor - Cover palette colour painted under the artwork.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.coverStyle - Staged collapse opacity shared with the artwork group.
 * @param root0.enterStyle - Morph enter pose (opacity plus shared slide).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.slotProps - Placeholder geometry handed to the shared morph layer.
 * @param root0.styles - Fullscreen player styles (favorite button reuse).
 */
export const CompactPlaylistCoverRow = memo(
  ({
    artworkEnterStyle,
    audio,
    backgroundColor,
    blurhash,
    coverStyle,
    enterStyle,
    onAddToPlaylist,
    slotProps,
    styles,
  }: {
    artworkEnterStyle?: AnimatedStyle<ViewStyle>
    audio: AudioPlayerData
    backgroundColor?: string
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    enterStyle?: AnimatedStyle<ViewStyle>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    slotProps?: MorphSlotProps
    styles: ReturnType<typeof createStyles>
  }) => {
    const listTargetId = useFocusTarget('sheetList')
    const registerSheetAction = useFocusTargetRegistration('sheetAction')
    const { focusHandlersFor } = useSheetChromeDownFocus()
    // The ref also feeds the web page chain; native chain props stay inert there.
    const sheetFocus = {
      addToPlaylist: {
        ...focusHandlersFor('addToPlaylist'),
        nextFocusDown: listTargetId,
        ref: registerSheetAction,
      },
      favorite: {
        ...focusHandlersFor('favorite'),
        nextFocusDown: listTargetId,
      },
    }

    return (
      <Animated.View style={[playlistInlineStyles.compactRow, coverStyle]}>
        <View {...(slotProps ?? {})} style={playlistInlineStyles.compactArtwork}>
          <Animated.View style={[StyleSheet.absoluteFill, artworkEnterStyle]}>
            <ArtworkSquare audio={audio} blurhash={blurhash} backgroundColor={backgroundColor} />
          </Animated.View>
        </View>
        <View style={playlistInlineStyles.compactTextContainer} />
        <Animated.View style={[playlistInlineStyles.compactFavorites, enterStyle]}>
          <PlayerFavoriteButtons
            audio={audio}
            styles={styles}
            focus={sheetFocus}
            onAddToPlaylist={onAddToPlaylist}
          />
        </Animated.View>
      </Animated.View>
    )
  },
)
