import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { usePageDownFocusTarget } from '../../lib/list-navigation/focusTargetQueries'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { IconButton } from '../icon-button/IconButton'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { MIN_TOUCH_TARGET } from '../theme/themed'
import { type RefreshButtonProps } from './refresh-button.types'

const ICON_SIZE = 24

/**
 * Native header refresh button: touch devices pull to refresh with their own
 * `RefreshControl`, while Android TV has no touch gesture and a remote cannot
 * pull. There the screen passes the same reload handler and the button renders
 * as a D-pad focus stop; Down from it lands on the page list target like the
 * help button.
 * @param root0 - Component props.
 * @param root0.onRefresh - Screen reload handler; absent hides the button.
 * @param root0.refreshing - Whether the screen reload is running.
 */
export const RefreshButton = ({ onRefresh, refreshing = false }: RefreshButtonProps) => {
  const isTV = isTVPlatform()
  const pageDownTarget = usePageDownFocusTarget()
  const { currentTheme } = useTheme()

  if (!isTV || onRefresh === undefined) return null

  if (refreshing)
    return (
      <View style={styles.spinner}>
        <ActivityIndicator color={currentTheme.primary} />
      </View>
    )

  return (
    <IconButton
      accessibilityLabel='Обновить'
      nextFocusDown={pageDownTarget}
      onPress={() => void onRefresh()}
      Icon={<Ionicons size={ICON_SIZE} name='refresh-outline' color={currentTheme.primary} />}
    />
  )
}

const styles = StyleSheet.create({
  spinner: {
    alignItems: 'center',
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
})
