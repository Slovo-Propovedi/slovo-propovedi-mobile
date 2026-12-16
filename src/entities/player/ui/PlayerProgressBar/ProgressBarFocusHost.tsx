import { type ReactNode } from 'react'
import { Platform, Pressable, type StyleProp, TVFocusGuideView, type ViewStyle } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { SliderFocusRing, webNoFocusOutlineStyle } from 'shared/ui'
import { RADIUSES } from 'shared/ui/theme'

const SEEK_SLIDER_LABEL = 'Перетащить полосу'
const MILLIS_PER_SECOND = 1000
const WEB_TAB_STOP = 0
// OK/Enter on the focused bar intentionally does nothing: the bar is a seek
// surface, not a button. The handler only exists to keep the host pressable.
const ignoreBarPress = () => {}

/**
 * Platform focus host for the progress bar: a web tab stop and an Android
 * D-pad target around the plain scrub surface.
 * @param props - Focus state, value readout, and the bar content to wrap.
 * @param props.children - The bar's scrub surface and time labels.
 * @param props.containerStyle - Outer container styling from the bar's theme sheet.
 * @param props.duration - Track length in milliseconds.
 * @param props.dpadFocus - Strict chain focus links of the bar host.
 * @param props.isFocused - Whether the bar currently holds keyboard/D-pad focus.
 * @param props.onBlur - Reports focus loss to the focus owner.
 * @param props.onFocus - Reports focus gain to the focus owner.
 * @param props.position - Playback position in milliseconds.
 * @param props.style - Caller overrides for the host container.
 */
export const ProgressBarFocusHost = ({
  children,
  containerStyle,
  dpadFocus,
  duration,
  isFocused,
  onBlur,
  onFocus,
  position,
  style,
}: {
  children: ReactNode
  containerStyle: StyleProp<ViewStyle>
  dpadFocus?: DpadFocusTarget
  duration: number
  isFocused: boolean
  onBlur: () => void
  onFocus: () => void
  position: number
  style?: StyleProp<ViewStyle>
}) => {
  const isAndroid = Platform.OS === 'android'
  const isWeb = Platform.OS === 'web'
  const { ref, ...focusProps } = dpadFocus ?? {}

  const bar = (
    <Pressable
      ref={ref}
      role='slider'
      {...focusProps}
      onBlur={onBlur}
      onFocus={onFocus}
      aria-valuemin={0}
      focusable={isAndroid}
      onPress={ignoreBarPress}
      accessibilityLabel={SEEK_SLIDER_LABEL}
      tabIndex={isWeb ? WEB_TAB_STOP : undefined}
      aria-valuemax={Math.floor(duration / MILLIS_PER_SECOND)}
      aria-valuenow={Math.floor(position / MILLIS_PER_SECOND)}
      style={[containerStyle, isWeb && webNoFocusOutlineStyle, style]}
    >
      {children}
      {/* Last child + own zIndex: the ring must paint over the bar's own fills. */}
      {isFocused ? <SliderFocusRing radius={RADIUSES.low} /> : null}
    </Pressable>
  )

  if (!isAndroid) return bar

  // Android TV keeps the D-pad on the bar: horizontal focus search inside the
  // guide finds only the bar itself, so arrows seek instead of moving focus.
  return (
    <TVFocusGuideView trapFocusLeft trapFocusRight style={containerStyle}>
      {bar}
    </TVFocusGuideView>
  )
}
