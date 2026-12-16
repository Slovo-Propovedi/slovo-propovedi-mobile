import { memo } from 'react'
import { Text, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { useFocusTarget, useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { type DpadFocusTarget, isDpadNavigationPlatform } from 'shared/lib/tv'
import { useListFocusTargetId } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

/**
 * Header of the inline queue: the playlist title (sheet-style bold) plus the
 * injected playlist menu slot, threaded from the app through the widget. The
 * surrounding sticky cell (`PlaylistInlineStickyBand`) carries the opaque
 * backdrop copy and the morph enter pose. The title keeps the theme text token
 * for light-theme legibility; the menu sits on the dark backdrop mask that the
 * band paints in both themes, so its trigger stays fixed white.
 * @param root0 - Header props.
 * @param root0.playlist - Queue supplying the title.
 * @param root0.playlistMenuComponent - Injected header menu (e.g. PlaylistSheetMenu).
 */
export const PlaylistInlineHeader = memo(
  ({
    playlist,
    playlistMenuComponent: PlaylistMenuComponent,
  }: {
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
  }) => {
    const { currentTheme } = useTheme()
    const listTargetId = useListFocusTargetId()
    const sheetActionTargetId = useFocusTarget('sheetAction')
    const registerSheetMenu = useFocusTargetRegistration('sheetMenu')
    const menuDpadFocus: DpadFocusTarget | undefined = isDpadNavigationPlatform()
      ? {
          nextFocusDown: listTargetId,
          nextFocusUp: sheetActionTargetId,
          ref: registerSheetMenu,
        }
      : undefined

    return (
      <View style={playlistInlineStyles.headerRow}>
        <Text style={[playlistInlineStyles.headerTitle, { color: currentTheme.text }]}>
          {playlist.title}
        </Text>
        {PlaylistMenuComponent ? (
          <PlaylistMenuComponent
            playlist={playlist}
            iconColor={COLORS.white}
            dpadFocus={menuDpadFocus}
          />
        ) : null}
      </View>
    )
  },
)
