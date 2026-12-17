import { memo } from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import {
  useFocusTarget,
  useFocusTargetRegistration,
  useSheetChromeDownFocus,
} from 'shared/lib/list-navigation'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { COLORS, FONT_SIZES, INDENTS, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type MorphSlotProps } from '../../model/useMorphSlots'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerTrackText } from '../PlayerTrackText'
import { ArtworkSquare } from './ArtworkSquare'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Compact header of the inline queue: the artwork square shrinks to a row-sized
 * slot next to the track title/subtitle, while the favorite cluster moves up
 * from the bottom actions row. In list mode it is plain scroll content, so the
 * artwork is painted inside its own slot and rides the native list scroll with
 * the rest of the row; during the morph the shared layer owns the flight and
 * the slot stays empty.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the title and favorites.
 * @param root0.backgroundColor - Cover palette colour painted under the artwork.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.coverStyle - Staged collapse opacity shared with the artwork group.
 * @param root0.enterStyle - Morph enter pose (opacity plus shared slide).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue supplying the playlist-context subtitle.
 * @param root0.showArtwork - Whether the resting artwork is painted here.
 * @param root0.slotProps - Placeholder geometry handed to the shared morph layer.
 * @param root0.styles - Fullscreen player styles (favorite button reuse).
 */
export const CompactPlaylistCoverRow = memo(
  ({
    audio,
    backgroundColor,
    blurhash,
    coverStyle,
    enterStyle,
    onAddToPlaylist,
    playlist,
    showArtwork,
    slotProps,
    styles,
  }: {
    audio: AudioPlayerData
    backgroundColor?: string
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    enterStyle?: AnimatedStyle<ViewStyle>
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    showArtwork?: boolean
    slotProps?: MorphSlotProps
    styles: ReturnType<typeof createStyles>
  }) => {
    const subtitle = getPlayerSubtitle(audio, playlist)
    const listTargetId = useFocusTarget('sheetList')
    const menuTargetId = useFocusTarget('sheetMenu')
    const registerSheetAction = useFocusTargetRegistration('sheetAction')
    const { focusHandlersFor } = useSheetChromeDownFocus()
    const sheetFocus = isDpadNavigationPlatform()
      ? {
          addToPlaylist: {
            ...focusHandlersFor('addToPlaylist'),
            nextFocusDown: listTargetId,
            nextFocusUp: menuTargetId,
            ref: registerSheetAction,
          },
          favorite: {
            ...focusHandlersFor('favorite'),
            nextFocusDown: listTargetId,
            nextFocusUp: menuTargetId,
          },
        }
      : undefined

    return (
      <Animated.View style={[playlistInlineStyles.compactRow, coverStyle]}>
        <View {...(slotProps ?? {})} style={playlistInlineStyles.compactArtwork}>
          {showArtwork ? (
            <ArtworkSquare audio={audio} blurhash={blurhash} backgroundColor={backgroundColor} />
          ) : null}
        </View>
        <Animated.View style={[playlistInlineStyles.compactTextContainer, enterStyle]}>
          <PlayerTrackText
            subtitle={subtitle}
            fontSize={FONT_SIZES.lg}
            lineGap={INDENTS.lowest}
            title={audio.title || ''}
            titleColor={COLORS.white}
            subtitleColor={withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA)}
          />
        </Animated.View>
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
