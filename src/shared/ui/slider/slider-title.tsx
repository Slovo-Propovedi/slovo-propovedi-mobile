import { Entypo } from '@expo/vector-icons'
import { type GestureResponderEvent, Platform, Text, View } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { PressableButton } from '../pressable-button/PressableButton'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { RADIUSES } from '../theme/themed'
import { useInitialTvSliderFocus } from './lib/initialSliderFocus'
import { useSliderFocusRing } from './lib/useSliderFocusRing'
import { useSliderDpadGate } from './slider-dpad-gate-context'
import { SliderFocusRing } from './slider-focus-ring'
import { createSliderStyles as styles, webSliderTitlePressableStyle } from './slider.styles'

// Неразрывный пробел перед стрелкой: заголовок переносится на несколько строк,
// но стрелка всегда приклеена к последнему слову и не уезжает на отдельную строку.
const INLINE_ARROW_GAP = '\u00A0'

// Заголовок секции: текст переносится естественно на несколько строк, стрелка-
// «показать все» рендерится инлайн внутри того же Text и приклеена к концу текста.
// Pressable-обёртка даёт настоящую кнопку на web (Text с onPress — просто div).
// On Android the header is natively focusable only on a TV build: the TV launch
// takes its initial focus here, while phones/tablets must never auto-focus it.
export const SliderTitle = ({
  fontSize,
  onKeyDown,
  onPress,
  title,
}: {
  fontSize: number
  /** Web: ArrowDown on the section header enters its slider at the first card. */
  onKeyDown?: (event: unknown) => void
  onPress?: (event: GestureResponderEvent) => void
  title?: string
}) => {
  const { currentTheme } = useTheme()
  const focusRing = useSliderFocusRing()
  const { claimsInitialFocus, releaseInitialFocus } = useInitialTvSliderFocus()
  const sliderStyles = styles(currentTheme)
  const dpadGate = useSliderDpadGate()
  const nativeFocusable =
    Platform.OS === 'android' ? isTVPlatform() && (dpadGate?.isEntered ?? true) : undefined
  const titleText = (
    <Text testID='title' style={[sliderStyles.title, { fontSize }]}>
      {title}
      {INLINE_ARROW_GAP}
      <Entypo size={fontSize} name='chevron-right' color={currentTheme.text} />
    </Text>
  )
  // Last child + own zIndex: the ring is painted above the title glyphs.
  const focusRingElement = focusRing.isFocused ? <SliderFocusRing radius={RADIUSES.low} /> : null

  return (
    <PressableButton
      onPress={onPress}
      focusRingDisabled
      onKeyDown={onKeyDown}
      accessibilityLabel={title}
      focusable={nativeFocusable}
      testID='slider-title-button'
      style={Platform.OS === 'web' ? webSliderTitlePressableStyle : undefined}
      onBlur={() => {
        focusRing.onBlur()
        releaseInitialFocus()
      }}
      onFocus={() => {
        focusRing.onFocus()
        releaseInitialFocus()
      }}
      hasTVPreferredFocus={claimsInitialFocus && (dpadGate === null || dpadGate.isEntered)}
    >
      {Platform.OS === 'android' ? (
        <View style={sliderStyles.titleBounds}>
          {titleText}
          {focusRingElement}
        </View>
      ) : (
        <>
          {titleText}
          {focusRingElement}
        </>
      )}
    </PressableButton>
  )
}
