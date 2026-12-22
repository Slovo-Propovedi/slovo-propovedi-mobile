import { MaterialCommunityIcons } from '@expo/vector-icons'
import { type FocusEvent } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { FocusRingSurfaceProvider } from 'shared/ui'
import { TouchableButton } from 'shared/ui/touchable-button'
import { heroControlsStyles as styles } from './PlaylistHeroControls.styles'

const PLAY_ICON_SIZE = 32
const PLAY_LABEL = 'Слушать плейлист'

/**
 * Hero play pill: the icon-only smart play-all action in the controls row.
 * @param props - Pill colors, width, disabled state and focus/press handlers.
 * @param props.backgroundColor - Pill fill matching the playlist palette contrast.
 * @param props.iconColor - Play glyph color matching the pill fill.
 * @param props.isDisabled - Whether the playlist has no playable target.
 * @param props.nextFocusDown - Native view id Down should focus.
 * @param props.nextFocusUp - Native view id Up should focus.
 * @param props.onFocus - Reports focus for the page chrome scroll.
 * @param props.onPress - Starts the smart play-all target.
 * @param props.width - Pill width from the trusted viewport.
 */
export const PlaylistHeroPlayButton = ({
  backgroundColor,
  iconColor,
  isDisabled,
  nextFocusDown,
  nextFocusUp,
  onFocus,
  onPress,
  width,
}: {
  backgroundColor: string
  iconColor: string
  isDisabled: boolean
  nextFocusDown?: number
  nextFocusUp?: number
  onFocus?: (event: FocusEvent) => void
  onPress: () => void
  width: number
}) => (
  <OnboardingTarget id='playlist.playback'>
    <FocusRingSurfaceProvider backgroundColor={backgroundColor}>
      <TouchableButton
        onPress={onPress}
        onFocus={onFocus}
        disabled={isDisabled}
        nextFocusUp={nextFocusUp}
        nextFocusDown={nextFocusDown}
        accessibilityLabel={PLAY_LABEL}
        style={[styles.playPill, { backgroundColor, width }, isDisabled && styles.playPillDisabled]}
      >
        <MaterialCommunityIcons name='play' color={iconColor} size={PLAY_ICON_SIZE} />
      </TouchableButton>
    </FocusRingSurfaceProvider>
  </OnboardingTarget>
)
