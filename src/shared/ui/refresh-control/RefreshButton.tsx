import Ionicons from '@expo/vector-icons/Ionicons'
import { useContext } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useHasFinePointer } from '../../lib/hooks/useHasFinePointer'
import { IconButton } from '../icon-button/IconButton'
import { useIsWideLayout } from '../layout/lib/useIsWideLayout'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { MIN_TOUCH_TARGET } from '../theme/themed'
import { type RefreshButtonProps } from './refresh-button.types'
import { RefreshContext } from './refreshContext'

const ICON_SIZE = 24

/**
 * Header refresh button for desktop web: a mouse cannot pull to refresh, so the
 * screen's `PullToRefresh` reload is offered as a button. Renders nothing on
 * touch devices (phones, tablets) and outside a `PullToRefresh`.
 * @param _props - Cross-platform props (unused on web; reload comes from `RefreshContext`).
 */
export const RefreshButton = (_props: RefreshButtonProps) => {
  const context = useContext(RefreshContext)
  const hasFinePointer = useHasFinePointer()
  const isWide = useIsWideLayout()
  const { currentTheme } = useTheme()

  if (!context || !hasFinePointer) return null

  // Wide already paints the refreshing state in the WideTopActions overlay, so
  // the button keeps its normal look there instead of showing a second spinner.
  if (context.refreshing && !isWide)
    return (
      <View style={styles.spinner}>
        <ActivityIndicator color={currentTheme.primary} />
      </View>
    )

  return (
    <IconButton
      accessibilityLabel='Обновить'
      onPress={() => void context.onRefresh()}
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
