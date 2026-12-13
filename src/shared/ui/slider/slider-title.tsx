import { Entypo } from '@expo/vector-icons'
import { type GestureResponderEvent, Text } from 'react-native'
import { PressableButton } from '../pressable-button/PressableButton'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { getSliderTitlePressableStyle, createSliderStyles as styles } from './slider.styles'

// Неразрывный пробел перед стрелкой: заголовок переносится на несколько строк,
// но стрелка всегда приклеена к последнему слову и не уезжает на отдельную строку.
const INLINE_ARROW_GAP = '\u00A0'

// Заголовок секции: текст переносится естественно на несколько строк, стрелка-
// «показать все» рендерится инлайн внутри того же Text и приклеена к концу текста.
// Pressable-обёртка даёт настоящую кнопку на web (Text с onPress — просто div).
export const SliderTitle = ({
  fontSize,
  onPress,
  title,
}: {
  fontSize: number
  onPress?: (event: GestureResponderEvent) => void
  title?: string
}) => {
  const { currentTheme } = useTheme()
  const sliderStyles = styles(currentTheme)

  return (
    <PressableButton
      onPress={onPress}
      accessibilityLabel={title}
      style={getSliderTitlePressableStyle(currentTheme)}
    >
      <Text testID='title' style={[sliderStyles.title, { fontSize }]}>
        {title}
        {INLINE_ARROW_GAP}
        <Entypo size={fontSize} name='chevron-right' color={currentTheme.text} />
      </Text>
    </PressableButton>
  )
}
