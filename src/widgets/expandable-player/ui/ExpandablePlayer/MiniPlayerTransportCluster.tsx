import { Ionicons } from '@expo/vector-icons'
import { View } from 'react-native'
import { PlayerRepeatToggle } from 'entities/player'
import { useFavoriteSermon } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'
import { MINI_PILL_FOCUS_SLOTS, useMiniPillFocusTarget } from './miniPillFocusContext'
import {
  type createWideMiniStyles,
  MINI_WIDE_ACTION_HIT_SLOP,
  MINI_WIDE_ACTION_ICON_SIZE,
} from './miniWideStyles'

const ADD_TO_FAVORITES_LABEL = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_LABEL = 'Убрать из избранного'
const TRANSPORT_CLUSTER_TEST_ID = 'mini-transport-cluster'

/**
 * Transport cluster of the wide pill: repeat, the reserved persistent-transport
 * slot and the favorite heart. The trio itself is the single persistent
 * transport; this cluster keeps the edge actions and the exact slot geometry.
 * @param root0 - Cluster props.
 * @param root0.audio - Current sermon (favorite target).
 * @param root0.styles - Wide-pill styles built for the active theme.
 */
export const MiniPlayerTransportCluster = ({
  audio,
  styles,
}: {
  audio: AudioPlayerData
  styles: ReturnType<typeof createWideMiniStyles>
}) => {
  const { currentTheme } = useTheme()
  const { isFavorite, toggleFavorite } = useFavoriteSermon(audio)
  const repeatFocus = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.repeat)
  const { ref: favoriteRef, ...favoriteFocus } =
    useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.favorite) ?? {}

  return (
    <View style={styles.transportCluster} testID={TRANSPORT_CLUSTER_TEST_ID}>
      <PlayerRepeatToggle
        dpadFocus={repeatFocus}
        style={styles.actionButton}
        inactiveColor={currentTheme.text}
        size={MINI_WIDE_ACTION_ICON_SIZE}
        hitSlop={MINI_WIDE_ACTION_HIT_SLOP}
      />
      <View testID='mini-transport-slot' style={[styles.transportControls, styles.transportSlot]} />
      <IconButton
        ref={favoriteRef}
        {...favoriteFocus}
        onPress={toggleFavorite}
        style={styles.actionButton}
        hitSlop={MINI_WIDE_ACTION_HIT_SLOP}
        accessibilityLabel={isFavorite ? REMOVE_FROM_FAVORITES_LABEL : ADD_TO_FAVORITES_LABEL}
        Icon={
          <Ionicons
            size={MINI_WIDE_ACTION_ICON_SIZE}
            name={isFavorite ? 'heart' : 'heart-outline'}
            style={[styles.icon, isFavorite && { color: currentTheme.primary }]}
          />
        }
      />
    </View>
  )
}
