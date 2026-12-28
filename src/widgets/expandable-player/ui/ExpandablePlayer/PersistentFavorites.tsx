import { useAtom } from '@reatom/npm-react'
import { StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import {
  useFocusTarget,
  useFocusTargetRegistration,
  useSheetChromeDownFocus,
} from 'shared/lib/list-navigation'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { type createStyles } from '../ExpandablePlayer/styles'
import { getControlsSectionFocus } from '../FullscreenContent/controlsSectionFocus'
import { useExpandFocusInert } from '../FullscreenContent/expandStagingContext'
import { type FullscreenControlsFocus } from '../FullscreenContent/fullscreenControlsFocus.types'
import { PlayerFavoriteButtons } from '../FullscreenContent/PlayerFavoriteButtons'
import { usePersistentFavoritesStyle } from './usePersistentFavoritesStyle'

/**
 * The single continuously mounted [♥][＋] cluster of the fullscreen player: it
 * emerges beside the fullscreen title on expand, flies to the compact queue
 * row favorites slot on queue open and back to the fullscreen slot on close
 * without unmounting. At queue rest it swaps its focus seams to the compact
 * row's chain (sheetAction registration, Down to the list) so TV/D-pad and the
 * web page chain keep working.
 * @param root0 - Favorites props.
 * @param root0.audio - Current sermon backing the favorites.
 * @param root0.expanded - Whether the fullscreen player is open.
 * @param root0.focusChain - Fullscreen controls focus chain (TV).
 * @param root0.isExpandedSettled - Whether the expand flight has settled.
 * @param root0.isMorphing - Whether the cover ↔ queue morph is in flight.
 * @param root0.isQueueSurface - Whether the queue surface owns the clip window.
 * @param root0.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.styles - Fullscreen player styles.
 */
export const PersistentFavorites = ({
  audio,
  expanded,
  focusChain,
  isExpandedSettled,
  isMorphing,
  isQueueSurface,
  morphProgress,
  onAddToPlaylist,
  progress,
  styles,
}: {
  audio: AudioPlayerData
  expanded: boolean
  focusChain?: FullscreenControlsFocus
  isExpandedSettled: boolean
  isMorphing: boolean
  isQueueSurface: boolean
  morphProgress?: SharedValue<number>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  progress: SharedValue<number>
  styles: ReturnType<typeof createStyles>
}) => {
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const zeroMorph = useSharedValue(0)
  const inertProps = useExpandFocusInert()
  const listTargetId = useFocusTarget('sheetList')
  const registerSheetAction = useFocusTargetRegistration('sheetAction')
  const { focusHandlersFor } = useSheetChromeDownFocus()
  const { favoriteFocus } = getControlsSectionFocus(focusChain)
  const { clipTop, frame, poseStyle } = usePersistentFavoritesStyle({
    isQueueSurface,
    morphProgress: morphProgress ?? zeroMorph,
    progress,
  })
  const queueFocus = {
    addToPlaylist: {
      ...focusHandlersFor('addToPlaylist'),
      nextFocusDown: listTargetId,
      ref: registerSheetAction,
    },
    favorite: { ...focusHandlersFor('favorite'), nextFocusDown: listTargetId },
  }
  const focus = showPlaylist
    ? queueFocus
    : { addToPlaylist: favoriteFocus?.addToPlaylist, favorite: favoriteFocus?.favorite }
  const isActive = expanded && isExpandedSettled

  return (
    <View
      {...inertProps}
      accessibilityElementsHidden={!isActive}
      pointerEvents={isActive && !isMorphing ? 'box-none' : 'none'}
      importantForAccessibility={isActive ? 'yes' : 'no-hide-descendants'}
      style={[localStyles.clipWindow, { top: isQueueSurface ? clipTop : 0 }]}
    >
      <Animated.View style={[localStyles.layer, frame, poseStyle]}>
        <PlayerFavoriteButtons
          audio={audio}
          focus={focus}
          styles={styles}
          onAddToPlaylist={onAddToPlaylist}
        />
      </Animated.View>
    </View>
  )
}

const localStyles = StyleSheet.create({
  clipWindow: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
  },
  layer: { position: 'absolute' },
})
