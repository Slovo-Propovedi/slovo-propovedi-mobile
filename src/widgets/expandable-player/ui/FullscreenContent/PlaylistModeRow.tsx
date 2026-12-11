import { Entypo } from '@expo/vector-icons'
import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { PlayerRepeatToggle } from 'entities/player'
import { IconButton } from 'shared/ui/icon-button'
import { type createStyles } from '../ExpandablePlayer/styles'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

const BACK_TO_COVER_LABEL = 'Показать обложку'

/**
 * Mode row of the inline queue: the repeat toggle plus the playlist button,
 * which now returns to the cover view. The ⋮ song-menu anchor does NOT live here
 * — it sits in the compact cover row (list mode) or the cover actions row.
 * @param root0 - Row props.
 * @param root0.onClosePlaylist - Returns the content to the cover view.
 * @param root0.styles - Fullscreen player styles (side control sizing/icons).
 */
export const PlaylistModeRow = ({
  onClosePlaylist,
  styles,
}: {
  onClosePlaylist: () => void
  styles: ReturnType<typeof createStyles>
}) => (
  <View style={[styles.actionsRow, playlistInlineStyles.modeRow]}>
    <OnboardingTarget id='player-fullscreen.repeat'>
      <PlayerRepeatToggle style={styles.sideControl} />
    </OnboardingTarget>
    <OnboardingTarget id='player-fullscreen.playlist'>
      <IconButton
        onPress={onClosePlaylist}
        style={styles.sideControl}
        accessibilityLabel={BACK_TO_COVER_LABEL}
        Icon={<Entypo name='list' style={styles.controlIcon} />}
      />
    </OnboardingTarget>
  </View>
)
