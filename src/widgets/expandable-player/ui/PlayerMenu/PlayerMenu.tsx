import { useAtom } from '@reatom/npm-react'
import { useEffect } from 'react'
import { Platform, Pressable, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaybackRate, usePlaybackRate } from 'entities/player'
import { useMenuArrowFocus } from 'shared/lib/arrow-group'
import { hapticLight } from 'shared/lib/haptics'
import { reportError } from 'shared/model/error-dialog'
import { useTheme } from 'shared/ui/theme'
import { playerMenuViewAtom } from '../../model/playerMenuViewAtom'
import { styles } from './PlayerMenu.styles'
import { PlayerMenuItems } from './PlayerMenuItems'
import { PlayerSpeedMenu } from './PlayerSpeedMenu'
import { useMenuRevealAnimation } from './useMenuRevealAnimation'

const BACKDROP_TEST_ID = 'player-menu-backdrop'
const WRAPPER_TEST_ID = 'player-menu-wrapper'

export const PlayerMenu = ({
  canRemoveFromPlaylist,
  isCached,
  onClose,
  onOpenSoundSettings,
  onRequestRemoveFromPlaylist,
  onShare,
  onShowDetails,
  onToggleCache,
  variant = 'sheet',
  visualState,
}: {
  canRemoveFromPlaylist: boolean
  isCached?: boolean
  onClose: () => void
  onOpenSoundSettings: () => void
  onRequestRemoveFromPlaylist?: () => void
  onShare: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  /** `sheet` — fullscreen popover with its own backdrop; `anchored` — content for an `AnchoredDropdown` portal. */
  variant?: 'anchored' | 'sheet'
  visualState: TrackCacheVisualState
}) => {
  const { currentTheme } = useTheme()
  const { rate, setPlaybackRate } = usePlaybackRate()
  const [view, setView] = useAtom(playerMenuViewAtom)
  const { backdropStyle, handleLayout, wrapperStyle } = useMenuRevealAnimation()
  const { containerRef, menuProps } = useMenuArrowFocus({ visible: variant === 'sheet' })

  // The menu view lives in a shared atom so the tour can open the speed page.
  // Reset it on unmount: the next menu open must start on the main page.
  useEffect(
    () => () => {
      setView('main')
    },
    [setView],
  )

  // Every simple menu action closes the popover right after it runs; the share
  // modal and the sheets live outside the menu, so they must open after the close.
  const closeAfter = (action: () => void) => () => {
    action()
    onClose()
  }

  const handleRemoveFromPlaylistPress = () => {
    onRequestRemoveFromPlaylist?.()
    onClose()
  }

  const handleSpeedSelect = (selectedRate: PlaybackRate) => {
    void setPlaybackRate(selectedRate).catch(reportError)
    onClose()
  }

  const wrapperBaseStyle = variant === 'sheet' ? styles.menuWrapper : styles.menuWrapperAnchored

  return (
    <>
      {variant === 'sheet' && (
        <Animated.View testID={BACKDROP_TEST_ID} style={[styles.backdrop, backdropStyle]}>
          <Pressable
            tabIndex={-1}
            focusable={false}
            onPress={onClose}
            onPressIn={hapticLight}
            style={styles.backdropPressable}
          />
        </Animated.View>
      )}
      <Animated.View testID={WRAPPER_TEST_ID} style={[wrapperBaseStyle, wrapperStyle]}>
        <View
          ref={variant === 'sheet' ? containerRef : undefined}
          {...(variant === 'sheet' ? menuProps : {})}
          onLayout={handleLayout}
          style={[styles.menuContainer, { backgroundColor: currentTheme.surface }]}
          accessibilityRole={variant === 'sheet' && Platform.OS === 'web' ? 'menu' : undefined}
        >
          {view === 'main' ? (
            <PlayerMenuItems
              rate={rate}
              isCached={isCached}
              visualState={visualState}
              onShare={closeAfter(onShare)}
              onShowSpeed={() => setView('speed')}
              onDetails={closeAfter(onShowDetails)}
              onToggleCache={closeAfter(onToggleCache)}
              onOpenSoundSettings={closeAfter(onOpenSoundSettings)}
              onRemoveFromPlaylist={
                canRemoveFromPlaylist ? handleRemoveFromPlaylistPress : undefined
              }
            />
          ) : (
            <PlayerSpeedMenu
              currentRate={rate}
              onSelect={handleSpeedSelect}
              onBack={() => setView('main')}
            />
          )}
        </View>
      </Animated.View>
    </>
  )
}
